const bcrypt = require("bcryptjs");
const User = require("../models/User");
const apiResponse = require("../helpers/apiResponse");
const { sendOtp } = require("../helpers/otpHelper");
const { validationResult } = require("express-validator");

const registerUser = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return apiResponse.validationErrorWithData(
        res,
        "Validation Error",
        errors.array()
      );
    }

    const { email, password, phone } = req.body;

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return apiResponse.errorResponse(res, "Email already registered", 409);
    }

    const existingPhone = await User.findOne({ phone });
    if (existingPhone) {
      return apiResponse.errorResponse(
        res,
        "Phone number already registered",
        409
      );
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      email,
      password: hashedPassword,
      phone,
    });

    await newUser.save();

    const userData = {
      id: newUser._id,
      email: newUser.email,
      phone: newUser.phone,
    };

    return apiResponse.successResponseWithData(
      res,
      "User registered successfully",
      userData
    );
  } catch (error) {
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

const loginUser = async (req, res) => {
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
    let user;
    let loginMethod = "";

    if (email) {
      user = await User.findOne({ email });
      if (!user) {
        return apiResponse.errorResponse(res, "User not found", 404);
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return apiResponse.errorResponse(res, "Invalid credentials", 401);
      }
      loginMethod = "email";
    } else if (phone) {
      user = await User.findOne({ phone });
      if (!user) {
        return apiResponse.errorResponse(res, "User not found", 404);
      }
      loginMethod = "phone";
    } else {
      return apiResponse.errorResponse(res, "Email or Phone is required", 400);
    }
    await sendOtp(user, loginMethod);

    return apiResponse.successResponse(res, "OTP sent successfully");
  } catch (error) {
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

// --------------------------------------BackUp Code--------------------------------------

// exports.register = async (req, res) => {
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return apiResponse.validationErrorWithData(
//         res,
//         "Validation Error",
//         errors.array()
//       );
//     }

//     const { email, phone, password } = req.body;

//     const checks = [
//       { field: "email", value: email, message: "Email already registered" },
//       {
//         field: "phone",
//         value: phone,
//         message: "Phone number already registered",
//       },
//     ];

//     const existingUser = await Promise.all(
//       checks.map(async ({ field, value, message }) => {
//         if (!value) return null;
//         const exists = await User.findOne({ [field]: value });
//         return exists ? fieldError(field, value, message) : null;
//       })
//     );

//     const filteredErrors = existingUser.filter(Boolean);

//     if (filteredErrors.length > 0) {
//       return apiResponse.validationErrorWithData(
//         res,
//         "Validation Error",
//         filteredErrors
//       );
//     }

//     const hashedPassword = await bcrypt.hash(password, 10);
//     const newUser = new User({ email, phone, password: hashedPassword });

//     await newUser.save();

//     const { otpCode, emailToken } = await generateOtpAndToken(newUser);

//     // sendOtpSms(phone, otpCode).catch(console.error);
//     console.log("OTP for phone verification:", otpCode);

//     sendVerificationEmail(email, emailToken).catch(console.error);

//     return apiResponse.successResponse(
//       res,
//       "User registered. Verify email & phone."
//     );
//   } catch (error) {
//     return apiResponse.errorResponse(res, "Internal Server Error");
//   }
// };

// ------------------------Register And Verify User Otp Store DB Start------------------------
// exports.register = async (req, res) => {
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return apiResponse.validationErrorWithData(
//         res,
//         "Validation Error",
//         errors.array()
//       );
//     }

//     const { email, phone, password, user_name } = req.body;

//     const existingUser = await User.findOne({
//       $or: [{ email }, { phone }],
//     });

//     if (existingUser) {
//       if (existingUser.email_verified && existingUser.phone_verified) {
//         return apiResponse.validationErrorWithData(res, "Validation Error", [
//           {
//             field: "email/phone",
//             message: "User already registered and verified. Please login.",
//           },
//         ]);
//       }

//       const existingOtp = await Otp.findOne({
//         userId: existingUser._id,
//         expiresAt: { $gte: Date.now() },
//         type: "phone",
//       });

//       const existingEmailToken = await Otp.findOne({
//         userId: existingUser._id,
//         expiresAt: { $gte: Date.now() },
//         type: "email",
//       });

//       if (existingOtp && existingEmailToken) {
//         return apiResponse.validationErrorWithData(res, "Validation Error", [
//           {
//             field: "email/phone",
//             message: "OTP and email token already sent, please verify.",
//           },
//         ]);
//       } else {
//         await Otp.deleteMany({ userId: existingUser._id });

//         const { otpCode, emailToken } = await generateOtpAndToken(existingUser);
//         sendVerificationEmail(existingUser.email, emailToken).catch(
//           console.error
//         );

//         sendOtpSms(existingUser.phone, otpCode).catch(console.error);

//         return apiResponse.successResponse(
//           res,
//           "OTP re-sent for phone and email verification."
//         );
//       }
//     }

//     const hashedPassword = await bcrypt.hash(password, 10);
//     const newUser = new User({
//       email,
//       phone,
//       password: hashedPassword,
//       user_name,
//     });
//     await newUser.save();

//     const { otpCode, emailToken } = await generateOtpAndToken(newUser);

//     sendOtpSms(phone, otpCode).catch(console.error);

//     sendVerificationEmail(email, emailToken).catch(console.error);

//     return apiResponse.successResponse(
//       res,
//       "User registered. Please verify email and phone."
//     );
//   } catch (error) {
//     console.error("Registration error:", error);
//     return apiResponse.errorResponse(res, "Internal Server Error");
//   }
// };

// exports.verifyUser = async (req, res) => {
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return apiResponse.validationErrorWithData(
//         res,
//         "Validation Error",
//         errors.array()
//       );
//     }

//     const { type, token, otp, phone } = req.body;
//     let userId, otpRecord;

//     if (type === "email") {
//       if (!token) {
//         return apiResponse.validationErrorWithData(
//           res,
//           "Token is required for email verification"
//         );
//       }

//       try {
//         const decoded = jwt.verify(token, process.env.EMAIL_SECRET);
//         userId = decoded.id;
//       } catch (err) {
//         return apiResponse.errorResponse(res, "Invalid or expired token", 400);
//       }
//       const user = await User.findById({ _id: userId });
//       if (!user) {
//         return apiResponse.notFoundResponse(res, "User not found", 404);
//       }
//       if (user.email_verified) {
//         return apiResponse.errorResponse(res, "Email already verified", 400);
//       }
//       otpRecord = await Otp.findOne({ userId, type });
//       if (!otpRecord) {
//         return apiResponse.errorResponse(res, "Invalid or expired token", 400);
//       }
//     } else if (type === "phone") {
//       if (!otp || !phone) {
//         return apiResponse.validationErrorWithData(
//           res,
//           "OTP and phone number are required for phone verification"
//         );
//       }
//       let user = await User.findOne({ phone });
//       if (!user) {
//         return apiResponse.errorResponseWithData(res, "Validation Error", [
//           fieldError("phone", phone, "Phone number not registered"),
//         ]);
//       }
//       if (user.phone_verified) {
//         return apiResponse.errorResponse(
//           res,
//           "Phone number already verified",
//           400
//         );
//       }
//       otpRecord = await Otp.findOne({ userId: user._id, type });

//       if (!otpRecord || otpRecord.expiresAt < Date.now()) {
//         return apiResponse.errorResponse(res, "Invalid or expired OTP", 400);
//       }

//       userId = otpRecord.userId;

//       const isValid = await bcrypt.compare(otp, otpRecord.otp);
//       if (!isValid) {
//         return apiResponse.errorResponse(res, "Invalid OTP", 400);
//       }
//     } else {
//       return apiResponse.errorResponse(res, "Invalid verification type", 400);
//     }

//     const user = await User.findById({ _id: userId });
//     if (!user) {
//       return apiResponse.notFoundResponse(res, "User not found", 404);
//     }

//     if (type === "email") user.email_verified = true;
//     if (type === "phone") user.phone_verified = true;

//     await user.save();
//     await Otp.deleteMany({ userId, type });

//     return apiResponse.successResponse(res, `${type} verified successfully.`);
//   } catch (error) {
//     return apiResponse.errorResponse(res, "Internal Server Error");
//   }
// };

// exports.login = async (req, res) => {
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return apiResponse.validationErrorWithData(
//         res,
//         "Validation Error",
//         errors.array()
//       );
//     }

//     const { email, phone, password } = req.body;
//     let user;

//     if (email) {
//       user = await User.findOne({ email });
//       if (!user) {
//         return apiResponse.validationErrorWithData(res, "Validation Error", [
//           fieldError("email", email, "Email not registered"),
//         ]);
//       }
//       const isMatch = await bcrypt.compare(password, user.password);
//       if (!isMatch) {
//         return apiResponse.validationErrorWithData(res, "Validation Error", [
//           fieldError("password", password, "Invalid password"),
//         ]);
//       }

//       if (!user.email_verified || !user.phone_verified) {
//         return apiResponse.errorResponse(
//           res,
//           "Verify email & phone before login",
//           403
//         );
//       }

//       const token = generateToken(user);
//       if (!user.customer_id) {
//         await createStripeCustomer(user);
//       }
//       return apiResponse.successResponseWithData(res, "Login successful", {
//         token,
//         user: {
//           email: user.email,
//           phone: user.phone,
//           customer_id: user.customer_id,
//           user_name: user.user_name,
//         },
//       });
//     } else if (phone) {
//       user = await User.findOne({ phone });
//       if (!user) {
//         return apiResponse.errorResponseWithData(res, "Validation Error", [
//           fieldError("phone", phone, "Phone number not registered"),
//         ]);
//       }
//       if (!user.email_verified || !user.phone_verified) {
//         return apiResponse.errorResponse(
//           res,
//           "Verify email & phone before login",
//           403
//         );
//       }

//       const otp = Math.floor(1000 + Math.random() * 9000).toString();
//       const hashedOtp = await bcrypt.hash(otp, 10);

//       await Otp.create({
//         userId: user._id,
//         otp: hashedOtp,
//         type: "phone_login",
//         expiresAt: new Date(Date.now() + 60 * 60 * 1000),
//       });

//       sendOtpSms(phone, otp).catch(console.error);

//       return apiResponse.successResponse(res, "OTP sent to your phone number");
//     } else {
//       return apiResponse.validationErrorWithData(
//         res,
//         "Email or Phone is required"
//       );
//     }
//   } catch (error) {
//     return apiResponse.errorResponse(res, "Internal Server Error");
//   }
// };

// exports.verifyLoginOTP = async (req, res) => {
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return apiResponse.validationErrorWithData(
//         res,
//         "Validation Error",
//         errors.array()
//       );
//     }

//     const { phone, otp } = req.body;

//     const user = await User.findOne({ phone });

//     if (!user) {
//       return apiResponse.errorResponseWithData(res, "Validation Error", [
//         fieldError("phone", phone, "Phone number not registered"),
//       ]);
//     }

//     const otpRecord = await Otp.findOne({
//       userId: user._id,
//       type: "phone_login",
//       expiresAt: { $gt: Date.now() },
//     }).sort({ createdAt: -1 });

//     if (!otpRecord) {
//       return apiResponse.errorResponse(res, "OTP expired or not found", 400);
//     }

//     const isValid = await bcrypt.compare(otp, otpRecord.otp);
//     if (!isValid) {
//       return apiResponse.errorResponse(res, "Invalid OTP", 400);
//     }

//     await Otp.deleteMany({ userId: user._id, type: "phone_login" });

//     const token = generateToken(user);
//     if (!user.customer_id) {
//       await createStripeCustomer(user);
//     }

//     return apiResponse.successResponseWithData(res, "Login successful", {
//       token,
//       user: {
//         email: user.email,
//         phone: user.phone,
//         customer_id: user.customer_id,
//       },
//     });
//   } catch (error) {
//     return apiResponse.errorResponse(res, "Internal Server Error");
//   }
// };

// exports.resendOtp = async (req, res) => {
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return apiResponse.validationErrorWithData(
//         res,
//         "Validation Error",
//         errors.array()
//       );
//     }

//     const { phone, email, type } = req.body;

//     if (!["phone", "phone_login", "forgot_password"].includes(type)) {
//       return apiResponse.validationErrorWithData(res, "Invalid OTP type");
//     }

//     let user;
//     if (type === "forgot_password") {
//       if (!email)
//         return apiResponse.validationErrorWithData(res, "Email is required");
//       user = await User.findOne({ email });
//     } else {
//       if (!phone)
//         return apiResponse.validationErrorWithData(res, "Phone is required");
//       user = await User.findOne({ phone });
//     }

//     if (!user) {
//       return apiResponse.notFoundResponse(res, "User not found");
//     }

//     await Otp.deleteMany({ userId: user._id, type });

//     const otpCode = Math.floor(1000 + Math.random() * 9000).toString();
//     const hashedOtp = await bcrypt.hash(otpCode, 10);

//     await Otp.create({
//       userId: user._id,
//       otp: hashedOtp,
//       type,
//       expiresAt: new Date(Date.now() + 2 * 60 * 1000),
//     });

//     if (type === "forgot_password") {
//       await sendOtpOnEmail(user.email, otpCode, "Forgot Password OTP").catch(
//         console.error
//       );
//     } else {
//       await sendOtpSms(user.phone, otpCode).catch(console.error);
//     }

//     return apiResponse.successResponse(
//       res,
//       `OTP resent for ${
//         type === "forgot_password" ? "email" : "phone"
//       } verification`
//     );
//   } catch (error) {
//     console.error("Resend OTP error:", error);
//     return apiResponse.errorResponse(res, "Internal Server Error");
//   }
// };
// ------------------------Register And Verify User Otp Store DB End------------------------

module.exports = { registerUser, loginUser };
