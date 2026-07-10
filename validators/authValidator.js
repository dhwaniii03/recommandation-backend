const { body } = require("express-validator");
const User = require("../models/User");
const Subscription = require("../models/Subscription");
const { default: mongoose } = require("mongoose");

const validateUser = [
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .trim()
    .isEmail()
    .withMessage("Invalid email format")
    .isLength({ max: 255 })
    .withMessage("Email is too long")
    .normalizeEmail({
      gmail_remove_dots: false,
      gmail_remove_subaddress: false,
      gmail_convert_googlemaildotcom: false,
    }),

  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long")
    .matches(/\d/)
    .withMessage("Password must contain at least one number")
    .matches(/[A-Z]/)
    .withMessage("Password must contain at least one uppercase letter")
    .matches(/[!@#$%^&*]/)
    .withMessage("Password must contain at least one special character")
    .escape(),

  body("phone")
    .notEmpty()
    .withMessage("Phone number is required")
    .trim()
    .escape(),

  body("user_name")
    .notEmpty()
    .withMessage("Username is required")
    .matches(/^[a-zA-Z][a-zA-Z0-9_]{3,30}$/)
    .withMessage(
      "Username must start with a letter and can contain 4 to 31 characters (letters, numbers, underscores only)"
    )
    .custom(async (value, { req }) => {
      const userWithThisUsername = await User.findOne({ user_name: value });

      if (!userWithThisUsername) return true;

      const userWithEmailOrPhone = await User.findOne({
        $or: [{ email: req.body.email }, { phone: req.body.phone }],
      });

      if (
        userWithEmailOrPhone &&
        userWithThisUsername._id.toString() ===
          userWithEmailOrPhone._id.toString()
      ) {
        return true;
      }

      throw new Error("Username already exists");
    })
    .trim()
    .escape(),
  body("review")
    .notEmpty()
    .withMessage("Review flag is required")
    .custom((value) => {
      const validValues = ["true", "false", true, false, "1", "0", 1, 0];
      if (!validValues.includes(value)) {
        throw new Error("Invalid review flag. Must be true or false");
      }
      return true;
    }),

  body("user_id").custom((value, { req }) => {
    const isReview =
      req.body.review === true ||
      req.body.review === "true" ||
      req.body.review === "1" ||
      req.body.review === 1;

    if (isReview) {
      if (!value || typeof value !== "string" || value.trim() === "") {
        throw new Error("User ID is required when review is true");
      }

      let decodedUserId;
      try {
        decodedUserId = Buffer.from(value, "base64").toString("utf8");
      } catch (err) {
        throw new Error("Invalid encoded user ID");
      }

      if (!mongoose.Types.ObjectId.isValid(decodedUserId)) {
        throw new Error("Invalid user ID");
      }
    }

    return true;
  }),
];

const validateLogin = [
  body("email")
    .optional()
    .isEmail()
    .withMessage("Invalid email format")
    .custom((value, { req }) => {
      if (!value && !req.body.phone) {
        throw new Error("Email or phone is required");
      }
      return true;
    }),

  body("phone")
    .optional()
    // .matches(/^\d{10}$/)
    // .withMessage("Invalid phone number")
    .custom((value, { req }) => {
      if (!value && !req.body.email) {
        throw new Error("Phone or email is required");
      }
      return true;
    }),

  body("password").custom((value, { req }) => {
    if (req.body.email && !value) {
      throw new Error("Password is required when logging in with email");
    }
    if (req.body.phone && value) {
      throw new Error("Password is not required for phone login");
    }
    return true;
  }),
];

const validateForgotPasswordRequest = [
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail({
      gmail_remove_dots: false,
      gmail_remove_subaddress: false,
      gmail_convert_googlemaildotcom: false,
    }),
];

const verifyUserValidation = [
  body("type")
    .notEmpty()
    .withMessage("Verification type is required")
    .isIn(["email", "phone"])
    .withMessage("Type must be either 'email' or 'phone'"),

  body("otp")
    .if(body("type").equals("phone"))
    .notEmpty()
    .withMessage("OTP is required for phone verification"),

  body("phone")
    .if(body("type").equals("phone"))
    .notEmpty()
    .withMessage("Phone number is required for phone verification"),

  body("token")
    .if(body("type").equals("email"))
    .notEmpty()
    .withMessage("Token is required for email verification"),
];

const validateVerifyLoginOTP = [
  body("otp")
    .exists()
    .withMessage("OTP is required")
    .matches(/^\d{6}$/)
    .withMessage("Invalid OTP format (must be 6 digits)"),

  body("phone")
    .exists()
    .withMessage("Phone number is required")
    .notEmpty()
    .withMessage("Phone number cannot be empty"),
];

const validateVerifyForgotOTP = [
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail({
      gmail_remove_dots: false,
      gmail_remove_subaddress: false,
      gmail_convert_googlemaildotcom: false,
    }),

  body("otp")
    .notEmpty()
    .withMessage("OTP is required")
    .isLength({ min: 6, max: 6 })
    .withMessage("OTP must be exactly 6 digits")
    .matches(/^\d{6}$/)
    .withMessage("OTP must be numeric"),
];

const validateResetPassword = [
  body("token").notEmpty().withMessage("Token is required"),

  body("newPassword")
    .notEmpty()
    .withMessage("New password is required")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long")
    .matches(/\d/)
    .withMessage("Password must contain at least one number")
    .matches(/[A-Z]/)
    .withMessage("Password must contain at least one uppercase letter")
    .matches(/[!@#$%^&*]/)
    .withMessage("Password must contain at least one special character"),

  body("confirmPassword")
    .notEmpty()
    .withMessage("Confirm password is required")
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error("Passwords do not match");
      }
      return true;
    }),
];

const validateUpdateProfile = [
  body("first_name")
    .optional()
    .isString()
    .withMessage("First name must be a string")
    .trim()
    .escape(),

  body("last_name")
    .optional()
    .isString()
    .withMessage("Last name must be a string")
    .trim()
    .escape(),

    body("card_shape")
    .optional()
    .isString()
    .withMessage("Card shape must be a string")
    .trim()
    .escape(),

  body("card_color")
    .optional()
    .isString()
    .withMessage("Card color must be a string")
    .trim()
    .escape(),
  
  body("user_name")
    .optional()
    .matches(/^[a-zA-Z0-9\-]+$/)
    .withMessage("Username can only contain letters, numbers, and hyphens")
    .custom(async (value, { req }) => {
      const existing = await User.findOne({ user_name: value.trim() });
      if (existing) {
        throw new Error("Username already taken");
      }

      return true;
    })
    .trim()
    .escape(),
];

const validateResendOtp = [
  body("type")
    .notEmpty()
    .withMessage("Type is required")
    .isIn(["phone", "phone_login", "forgot_password"])
    .withMessage("Invalid type value"),

  body("email")
    .if(body("type").equals("forgot_password"))
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format"),

  body("phone")
    .if(
      body("type").custom(
        (value, { req }) => req.body.type !== "forgot_password"
      )
    )
    .notEmpty()
    .withMessage("Phone is required"),
  // .matches(/^\d{10}$/)
  // .withMessage("Phone must be a valid 10-digit number"),
];

const validateSubscription = [
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .trim()
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail({
      gmail_remove_dots: false,
      gmail_remove_subaddress: false,
      gmail_convert_googlemaildotcom: false,
    })
    .custom(async (email) => {
      const exists = await Subscription.findOne({ email });
      if (exists) {
        throw new Error("Email is already subscribed");
      }
      return true;
    }),
];

module.exports = {
  validateUser,
  validateLogin,
  verifyUserValidation,
  validateVerifyLoginOTP,
  validateForgotPasswordRequest,
  validateVerifyForgotOTP,
  validateResetPassword,
  validateUpdateProfile,
  validateResendOtp,
  validateSubscription,
};
