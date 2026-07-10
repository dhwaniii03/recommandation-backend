const { body, param, query } = require("express-validator");
const { default: mongoose } = require("mongoose");

exports.validateSendOtp = [
  body("type")
    .notEmpty()
    .withMessage("Type is required")
    .isIn(["reviewer_email_login", "reviewer_phone_login"])
    .withMessage(
      "Type must be either 'reviewer_email_login' or 'reviewer_phone_login'"
    ),

  body("email")
    .if(body("type").equals("reviewer_email_login"))
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format"),

  body("phone")
    .if(body("type").equals("reviewer_phone_login"))
    .notEmpty()
    .withMessage("Phone number is required"),
  // .matches(/^\d{10}$/)
  // .withMessage("Phone must be a valid 10-digit number"),
];

exports.validateVerifyOtp = [
  body("type")
    .notEmpty()
    .isIn(["reviewer_email_login", "reviewer_phone_login"])
    .withMessage("Type must be reviewer_email_login or reviewer_phone_login"),

  body("otp")
    .notEmpty()
    .isLength({ min: 6, max: 6 })
    .withMessage("OTP must be 6 digits")
    .matches(/^\d{6}$/)
    .withMessage("OTP must be numeric"),

  body("email")
    .if(body("type").equals("reviewer_email_login"))
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Valid email is required"),

  body("phone")
    .if(body("type").equals("reviewer_phone_login"))
    .notEmpty()
    .withMessage("Phone number is required"),
  // .matches(/^\d{10}$/)
  // .withMessage("Phone must be a valid 10-digit number"),
];

exports.validateAddRecommendation = [
  body("title")
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ max: 150 })
    .withMessage("Title must be under 150 characters")
    .trim()
    .escape(),

  body("content")
    .notEmpty()
    .withMessage("Content is required")
    .isLength({ max: 1000 })
    .withMessage("Content must be under 1,000 characters")
    .trim()
    .escape(),

  body("reviewer_name")
    .notEmpty()
    .withMessage("Reviewer name is required")
    .matches(/^[\p{L}\p{N} .,'-]+$/u)
    .withMessage(
      "Reviewer name can contain letters, numbers, spaces, and common punctuation"
    )
    .trim(),

  body("relation")
    .notEmpty()
    .withMessage("Relation is required")
    .isLength({ max: 20 })
    .withMessage("Relation must be under 20 characters")
    .trim()
    .escape(),
];

exports.validateResendReviewerOtp = [
  body("type")
    .notEmpty()
    .isIn(["reviewer_email_login", "reviewer_phone_login"])
    .withMessage(
      "Type must be either 'reviewer_email_login' or 'reviewer_phone_login'"
    ),

  body("email")
    .if(body("type").equals("reviewer_email_login"))
    .notEmpty()
    .withMessage("Email is required for email login")
    .bail()
    .isEmail()
    .withMessage("Invalid email format"),

  body("phone")
    .if(body("type").equals("reviewer_phone_login"))
    .notEmpty()
    .withMessage("Phone number is required for phone login")
    .bail(),
  // .matches(/^\d{10}$/)
  // .withMessage("Phone number must be a valid 10-digit number"),
];

exports.updateApprovalValidator = [
  param("id")
    .exists()
    .withMessage("Recommendation ID is required")
    .bail()
    .isMongoId()
    .withMessage("Invalid recommendation ID"),

  body("approve")
    .exists()
    .withMessage("Approve field is required")
    .bail()
    .isBoolean({ strict: true })
    .withMessage("Approve field must be true or false (boolean)")
    .bail()
    .toBoolean(),
];

exports.validateUserName = [
  query("user_name")
    .notEmpty()
    .withMessage("Username query parameter is required")
    .trim()
    .escape(),
];

exports.validateUpdateNote = [
  body("note_id")
    .notEmpty()
    .withMessage("Note ID is required")
    .bail()
    .custom((value) => mongoose.Types.ObjectId.isValid(value))
    .withMessage("Invalid Note ID format"),

  body("card_shape")
    .optional()
    .bail()
    .isString()
    .withMessage("Card shape must be a string")
    .notEmpty()
    .withMessage("Card shape cannot be empty"),

  body("card_color")
    .optional()
    .bail()
    .isString()
    .withMessage("Card color must be a string")
    .notEmpty()
    .withMessage("Card color cannot be empty"),
];
