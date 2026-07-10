const { validationResult } = require("express-validator");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Otp = require("../models/Otp");
const User = require("../models/User");
const {
  sendVerificationEmail,
  sendOtpOnEmail,
} = require("../helpers/sendEmail");
const apiResponse = require("../helpers/apiResponse");
const createStripeCustomer = require("../utils/createStripeCustomer");
const { default: mongoose } = require("mongoose");
const Subscription = require("../models/Subscription");
const {
  sendPhoneVerificationOTP,
  verifyPhoneOTP,
} = require("../helpers/twilioHelper");
require("dotenv").config();

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, email: user.email, phone: user.phone },
    process.env.JWT_SECRET,
    {
      expiresIn: "24h",
    }
  );
};

const fieldError = (field, value, msg) => ({
  type: "field",
  value,
  msg,
  path: field,
  location: "body",
});

exports.register = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return apiResponse.validationErrorWithData(
        res,
        "Validation Error",
        errors.array()
      );
    }

    const { email, phone, password, user_name } = req.body;
    const TEST_MODE = process.env.TEST_MODE === "true";

    if (!phone.startsWith("+")) {
      return apiResponse.validationErrorWithData(res, "Validation Error", [
        {
          field: "phone",
          message: "Phone number must include country code",
        },
      ]);
    }

    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });

    // CASE 1: User already exists and is verified — block registration
    // if (
    //   existingUser &&
    //   existingUser.email_verified &&
    //   existingUser.phone_verified
    // ) {
    //   return apiResponse.validationErrorWithData(res, "Validation Error", [
    //     {
    //       field: "email/phone",
    //       message: "User already registered and verified. Please login.",
    //     },
    //   ]);
    // }

    // CASE 1: User already exists and is verified — block registration
    if (existingUser) {
      if (existingUser.email === email && existingUser.email_verified) {
        return apiResponse.validationErrorWithData(res, "Validation Error", [
          {
            field: "email",
            path: "email",
            msg: "User with this email already registered and verified. Please login.",
          },
        ]);
      }

      if (existingUser.phone === phone && existingUser.phone_verified) {
        return apiResponse.validationErrorWithData(res, "Validation Error", [
          {
            field: "phone",
            path: "phone",
            msg: "User with this phone already registered and verified. Please login.",
          },
        ]);
      }
    }

    const isReviewer = ["true", "1", 1, true].includes(req.body?.review);
    const customUserId = isReviewer ? req.body.user_id : null;

    // CASE 2: User exists but not verified — allow update and reverify
    if (existingUser) {
      // Check if requested username is different from stored one
      if (user_name !== existingUser.user_name) {
        const usernameTaken = await User.findOne({
          user_name,
          _id: { $ne: existingUser._id },
        });
        if (usernameTaken) {
          return apiResponse.validationErrorWithData(res, "Validation Error", [
            {
              field: "user_name",
              message: "Username already exists.",
            },
          ]);
        }
        existingUser.user_name = user_name;
      }

      // Update password if changed
      const passwordMatches = await bcrypt.compare(
        password,
        existingUser.password
      );
      if (!passwordMatches) {
        const hashedPassword = await bcrypt.hash(password, 10);
        existingUser.password = hashedPassword;
      }

      await existingUser.save();

      // Remove old email verification tokens
      await Otp.deleteMany({ userId: existingUser._id, type: "email" });

      // Generate and save new email token
      const emailToken = jwt.sign(
        {
          id: existingUser._id,
          email: existingUser.email,
          phone: existingUser.phone,
        },
        process.env.EMAIL_SECRET,
        { expiresIn: "1h" }
      );

      await Otp.create({
        userId: existingUser._id,
        token: emailToken,
        type: "email",
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      });

      // Send verification email
      sendVerificationEmail(
        existingUser.email,
        emailToken,
        isReviewer,
        customUserId
      ).catch(console.error);

      // Send phone OTP (skip in test mode)
      if (!TEST_MODE || phone !== process.env.TEST_PHONE_NUMBER) {
        // await client.verify.v2
        //   .services(process.env.TWILIO_VERIFY_SERVICE_SID)
        //   .verifications.create({ to: existingUser.phone, channel: "sms" });
        const result = await sendPhoneVerificationOTP(res, existingUser.phone);
        if (result?.success !== true) return result;
      }

      return apiResponse.successResponse(
        res,
        "User updated. Verification re-sent to email and phone."
      );
    }

    // CASE 3: Brand new user — create account
    const usernameTaken = await User.findOne({ user_name });
    if (usernameTaken) {
      return apiResponse.validationErrorWithData(res, "Validation Error", [
        {
          field: "user_name",
          message: "Username already exists.",
        },
      ]);
    }

    if (!TEST_MODE || phone !== process.env.TEST_PHONE_NUMBER) {
      // await client.verify.v2
      //   .services(process.env.TWILIO_VERIFY_SERVICE_SID)
      //   .verifications.create({ to: phone, channel: "sms" });
      const result = await sendPhoneVerificationOTP(res, phone);
      if (result?.success !== true) return result;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({
      email,
      phone,
      password: hashedPassword,
      user_name,
    });
    await newUser.save();

    const emailToken = jwt.sign(
      { id: newUser._id, email: newUser.email, phone: newUser.phone },
      process.env.EMAIL_SECRET,
      { expiresIn: "1h" }
    );

    await Otp.create({
      userId: newUser._id,
      token: emailToken,
      type: "email",
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    sendVerificationEmail(email, emailToken, isReviewer, customUserId).catch(
      console.error
    );

    return apiResponse.successResponse(
      res,
      "User registered. Please verify email and phone."
    );
  } catch (error) {
    console.error("Registration error:", error);
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.verifyUser = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return apiResponse.validationErrorWithData(
        res,
        "Validation Error",
        errors.array()
      );
    }

    const { type, token, otp, phone } = req.body;
    const TEST_MODE = process.env.TEST_MODE === "true";

    if (type === "email") {
      if (!token)
        return apiResponse.validationErrorWithData(
          res,
          "Token is required for email verification"
        );

      let decoded;
      try {
        decoded = jwt.verify(token, process.env.EMAIL_SECRET);
      } catch {
        return apiResponse.errorResponse(res, "Invalid or expired token", 400);
      }

      const user = await User.findById(decoded.id);
      if (!user) return apiResponse.notFoundResponse(res, "User not found");
      if (user.email_verified)
        return apiResponse.errorResponse(res, "Email already verified", 400);

      const otpRecord = await Otp.findOne({ userId: user._id, type: "email" });

      if (
        !otpRecord ||
        otpRecord.token !== token ||
        otpRecord.expiresAt < Date.now()
      ) {
        return apiResponse.errorResponse(res, "Invalid or expired token", 400);
      }

      user.email_verified = true;
      await user.save();
      await Otp.deleteMany({ userId: user._id, type: "email" });

      return apiResponse.successResponse(res, "Email verified successfully.");
    }

    if (type === "phone") {
      if (!otp || !phone) {
        return apiResponse.validationErrorWithData(
          res,
          "OTP and phone are required"
        );
      }

      if (!phone.startsWith("+")) {
        return apiResponse.validationErrorWithData(res, "Validation Error", [
          fieldError("phone", phone, "Phone number must include country code"),
        ]);
      }

      const user = await User.findOne({ phone });
      if (!user) {
        return apiResponse.errorResponse(res, "User not found", 404);
      }

      if (user.phone_verified)
        return apiResponse.errorResponse(res, "Phone already verified", 400);

      if (TEST_MODE && phone === process.env.TEST_PHONE_NUMBER) {
        if (otp !== "123456") {
          return apiResponse.errorResponse(res, "Invalid test OTP", 400);
        }
      } else {
        // const verifyCheck = await client.verify.v2
        //   .services(process.env.TWILIO_VERIFY_SERVICE_SID)
        //   .verificationChecks.create({ to: phone, code: otp });

        // if (verifyCheck.status !== "approved") {
        //   return apiResponse.errorResponse(res, "Invalid OTP", 400);
        // }
        const result = await verifyPhoneOTP(res, phone, otp);
        if (result?.success !== true) return result;
      }

      user.phone_verified = true;
      await user.save();

      return apiResponse.successResponse(res, "Phone verified successfully.");
    }

    return apiResponse.errorResponse(res, "Invalid verification type", 400);
  } catch (error) {
    console.error("Verification error:", error);
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return apiResponse.validationErrorWithData(
        res,
        "Validation Error",
        errors.array()
      );
    }

    const { email, phone, password } = req.body;
    const TEST_MODE = process.env.TEST_MODE === "true";

    let user;

    if (email) {
      user = await User.findOne({ email });
      if (!user) {
        return apiResponse.validationErrorWithData(res, "Validation Error", [
          fieldError("email", email, "Email not registered"),
        ]);
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return apiResponse.validationErrorWithData(res, "Validation Error", [
          fieldError("password", password, "Invalid password"),
        ]);
      }

      // if (!user.email_verified || !user.phone_verified) {
      //   return apiResponse.errorResponse(
      //     res,
      //     "Verify email & phone before login",
      //     403
      //   );
      // }

      const unverifiedFields = [];

      if (!user.email_verified) {
        unverifiedFields.push({
          type: "field",
          value: email || "",
          msg: "Email not verified",
          path: "email",
          location: "body",
        });
      }
      if (!user.phone_verified) {
        unverifiedFields.push({
          type: "field",
          value: phone || user.phone || "",
          msg: "Phone not verified",
          path: "phone",
          location: "body",
        });
      }
      if (unverifiedFields.length > 0) {
        return apiResponse.validationErrorWithData(
          res,
          "Validation Error",
          unverifiedFields
        );
      }

      const token = generateToken(user);
      if (!user.customer_id) {
        await createStripeCustomer(user);
      }

      return apiResponse.successResponseWithData(res, "Login successful", {
        token,
        user: {
          email: user.email,
          phone: user.phone,
          customer_id: user.customer_id,
          user_name: user.user_name,
        },
      });
    } else if (phone) {
      if (!phone.startsWith("+")) {
        return apiResponse.validationErrorWithData(res, "Validation Error", [
          fieldError("phone", phone, "Phone number must include country code"),
        ]);
      }
      user = await User.findOne({ phone });
      if (!user) {
        return apiResponse.errorResponseWithData(res, "Validation Error", [
          fieldError("phone", phone, "Phone number not registered"),
        ]);
      }

      if (!user.email_verified || !user.phone_verified) {
        return apiResponse.errorResponse(
          res,
          "Verify email & phone before login",
          403
        );
      }

      if (!TEST_MODE || phone !== process.env.TEST_PHONE_NUMBER) {
        // await client.verify.v2
        //   .services(process.env.TWILIO_VERIFY_SERVICE_SID)
        //   .verifications.create({ to: phone, channel: "sms" });
        const result = await sendPhoneVerificationOTP(res, phone);
        if (result?.success !== true) return result;
      }

      return apiResponse.successResponse(res, "OTP sent to your phone number");
    } else {
      return apiResponse.validationErrorWithData(
        res,
        "Email or Phone is required"
      );
    }
  } catch (error) {
    console.error("Login error:", error);
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.verifyLoginOTP = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return apiResponse.validationErrorWithData(
        res,
        "Validation Error",
        errors.array()
      );
    }

    const { phone, otp } = req.body;
    const TEST_MODE = process.env.TEST_MODE === "true";

    if (!phone.startsWith("+")) {
      return apiResponse.validationErrorWithData(res, "Validation Error", [
        fieldError("phone", phone, "Phone number must include country code"),
      ]);
    }

    const user = await User.findOne({ phone });
    if (!user) {
      return apiResponse.errorResponseWithData(res, "Validation Error", [
        fieldError("phone", phone, "Phone number not registered"),
      ]);
    }

    if (TEST_MODE && phone === process.env.TEST_PHONE_NUMBER) {
      if (otp !== "123456") {
        return apiResponse.errorResponse(res, "Invalid test OTP", 400);
      }
    } else {
      // const verifyCheck = await client.verify.v2
      //   .services(process.env.TWILIO_VERIFY_SERVICE_SID)
      //   .verificationChecks.create({ to: phone, code: otp });

      // if (verifyCheck.status !== "approved") {
      //   return apiResponse.errorResponse(res, "Invalid OTP", 400);
      // }

      const result = await verifyPhoneOTP(res, phone, otp);
      if (result?.success !== true) return result;
    }

    const token = generateToken(user);
    if (!user.customer_id) {
      await createStripeCustomer(user);
    }

    return apiResponse.successResponseWithData(res, "Login successful", {
      token,
      user: {
        email: user.email,
        phone: user.phone,
        customer_id: user.customer_id,
      },
    });
  } catch (error) {
    console.error("Login OTP verification error:", error);
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};
// ------------------------Auth Flow With Twillio End----------------

exports.getUserDetails = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).select("-password");

    if (!user) {
      return apiResponse.notFoundResponse(res, "User not found");
    }

    return apiResponse.successResponseWithData(
      res,
      "User details retrieved successfully",
      user
    );
  } catch (error) {
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.requestForgotPassword = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return apiResponse.validationErrorWithData(
        res,
        "Validation Error",
        errors.array()
      );
    }

    const { email } = req.body;
    if (!email) {
      return apiResponse.validationErrorWithData(res, "Email is required");
    }

    const user = await User.findOne({ email });
    if (!user) {
      return apiResponse.notFoundResponse(res, "Email not registered");
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedOtp = await bcrypt.hash(otpCode, 10);

    await Otp.create({
      userId: user._id,
      otp: hashedOtp,
      type: "forgot_password",
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    sendOtpOnEmail(
      email,
      otpCode,
      "Forgot Password OTP",
      "forgot-password"
    ).catch(console.error);

    return apiResponse.successResponse(res, "OTP sent to your email");
  } catch (err) {
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.verifyForgotOtp = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return apiResponse.validationErrorWithData(
        res,
        "Validation Error",
        errors.array()
      );
    }

    const { email, otp } = req.body;
    if (!email || !otp) {
      return apiResponse.validationErrorWithData(
        res,
        "Email and OTP are required"
      );
    }

    const user = await User.findOne({ email });
    if (!user) {
      return apiResponse.notFoundResponse(res, "Invalid email");
    }

    const otpRecord = await Otp.findOne({
      userId: user._id,
      type: "forgot_password",
      expiresAt: { $gt: Date.now() },
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return apiResponse.errorResponse(res, "OTP expired or not found", 400);
    }

    const isValid = await bcrypt.compare(otp, otpRecord.otp);
    if (!isValid) {
      return apiResponse.errorResponse(res, "Invalid OTP", 400);
    }

    await Otp.deleteMany({ userId: user._id, type: "forgot_password" });

    const resetToken = jwt.sign({ email }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    return apiResponse.successResponseWithData(
      res,
      "OTP verified successfully",
      { resetToken }
    );
  } catch (err) {
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return apiResponse.validationErrorWithData(
        res,
        "Validation Error",
        errors.array()
      );
    }

    const { token, newPassword, confirmPassword } = req.body;

    if (!token || !newPassword || !confirmPassword) {
      return apiResponse.validationErrorWithData(
        res,
        "All fields are required"
      );
    }

    if (newPassword !== confirmPassword) {
      return apiResponse.validationErrorWithData(res, "Validation Error", [
        fieldError(
          "confirmPassword",
          confirmPassword,
          "Passwords do not match"
        ),
      ]);
    }

    let email;
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      email = decoded.email;
    } catch (err) {
      return apiResponse.unauthorizedResponse(res, "Invalid or expired token");
    }

    const user = await User.findOne({ email });
    if (!user) {
      return apiResponse.notFoundResponse(res, "User not found");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    return apiResponse.successResponse(res, "Password reset successfully");
  } catch (err) {
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.resendOtp = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return apiResponse.validationErrorWithData(
        res,
        "Validation Error",
        errors.array()
      );
    }

    const { phone, email, type } = req.body;

    const validTypes = ["phone", "phone_login", "forgot_password"];
    if (!validTypes.includes(type)) {
      return apiResponse.validationErrorWithData(res, "Invalid OTP type");
    }

    let user;

    if (type === "forgot_password") {
      if (!email)
        return apiResponse.validationErrorWithData(res, "Email is required");
      user = await User.findOne({ email });
    } else {
      if (!phone)
        return apiResponse.validationErrorWithData(res, "Phone is required");
      user = await User.findOne({ phone });
    }

    if (!user) {
      return apiResponse.notFoundResponse(res, "User not found");
    }

    if (type === "forgot_password") {
      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      const hashedOtp = await bcrypt.hash(otpCode, 10);
      await Otp.deleteMany({ userId: user._id, type });
      await Otp.create({
        userId: user._id,
        otp: hashedOtp,
        type,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      });
      await sendOtpOnEmail(
        user.email,
        otpCode,
        "Forgot Password OTP",
        "forgot-password"
      );
      return apiResponse.successResponse(
        res,
        "OTP resent for email verification"
      );
    }

    const TEST_MODE = process.env.TEST_MODE === "true";
    const TEST_PHONE = process.env.TEST_PHONE_NUMBER;

    if (TEST_MODE && phone === TEST_PHONE) {
      return apiResponse.successResponse(res, "Test OTP sent successfully");
    }

    if (!phone.startsWith("+")) {
      return apiResponse.validationErrorWithData(res, "Validation Error", [
        fieldError("phone", phone, "Phone number must include country code"),
      ]);
    }

    // await client.verify.v2
    //   .services(process.env.TWILIO_VERIFY_SERVICE_SID)
    //   .verifications.create({ to: phone, channel: "sms" });

    const result = await sendPhoneVerificationOTP(res, phone);
    if (result?.success !== true) return result;

    return apiResponse.successResponse(
      res,
      "OTP resent for phone verification"
    );
  } catch (error) {
    console.error("Resend OTP error:", error);
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.getShareableLink = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).select("-password");

    if (!user) {
      return apiResponse.notFoundResponse(res, "User not found");
    }

    if (!user.premium) {
      return apiResponse.forbiddenResponse(
        res,
        "Please get premium first to get access to this feature"
      );
    }

    const encodedUserId = encodeURIComponent(
      Buffer.from(user._id.toString()).toString("base64")
    );

    const shareableLink = `/register/${encodedUserId}`;

    const baseUrl = process.env.FRONTEND_URL;
    const fullLink = `${baseUrl}${shareableLink}`;

    const socialLinks = {
      whatsapp: `https://wa.me/?text=${encodeURIComponent(fullLink)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        fullLink
      )}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
        fullLink
      )}`,
      telegram: `https://t.me/share/url?url=${encodeURIComponent(fullLink)}`,
    };

    return apiResponse.successResponseWithData(
      res,
      "Shareable link generated successfully",
      { shareableLink, socialLinks }
    );
  } catch (error) {
    return apiResponse.errorResponse(res, "Failed to generate shareable link");
  }
};

exports.getUserFullName = async (req, res) => {
  try {
    const { encodedUserId } = req.params;

    if (!encodedUserId) {
      return apiResponse.validationErrorWithData(res, "User ID is required");
    }

    let decodedUserId;
    try {
      decodedUserId = Buffer.from(encodedUserId, "base64").toString("utf8");
    } catch (error) {
      return apiResponse.validationErrorWithData(
        res,
        "Invalid encoded user ID"
      );
    }

    if (!mongoose.Types.ObjectId.isValid(decodedUserId)) {
      return apiResponse.validationErrorWithData(res, "Invalid user ID format");
    }

    const user = await User.findById(decodedUserId);
    if (!user) {
      return apiResponse.notFoundResponse(res, "User not found");
    }

    const firstName = user.first_name?.trim();
    const lastName = user.last_name?.trim();

    let fullName = "";

    if (firstName || lastName) {
      fullName = `${firstName || ""} ${lastName || ""}`.trim();
    } else {
      fullName = user.email.split("@")[0];
    }

    return apiResponse.successResponseWithData(
      res,
      "User full name retrieved successfully",
      {
        fullName,
      }
    );
  } catch (error) {
    return apiResponse.errorResponse(res, "Internal server error");
  }
};

exports.subscribeEmail = async (req, res) => {
  try {
    const { email } = req.body;

    const newSub = new Subscription({
      email,
      status: false,
    });

    await newSub.save();

    return apiResponse.successResponse(res, "Successfully subscribed!");
  } catch (err) {
    console.error("Subscription Error:", err);
    return apiResponse.errorResponse(res, "Failed to subscribe");
  }
};
