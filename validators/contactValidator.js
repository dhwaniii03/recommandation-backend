const { body } = require("express-validator");
const { default: mongoose } = require("mongoose");

const validateContact = [
    body("fullName")
        .notEmpty()
        .withMessage("Full name is required")
        .isLength({ min: 3 })
        .withMessage("Full name must be at least 3 characters")
        .matches(/^[\p{L}\p{N}\s.'-]+$/u)
        .withMessage(
            "Full name can contain letters, numbers, spaces, and punctuation like . ' -"
        )
        .trim(),

    body("phone")
        .notEmpty()
        .withMessage("Phone number is required")
        .matches(/^\+\d{10,15}$/)
        .withMessage("Phone number must include country code and digits only")
        .trim(),

    body("email")
        .notEmpty()
        .withMessage("Email is required")
        .isEmail()
        .withMessage("Invalid email format")
        .isLength({ max: 255 })
        .withMessage("Email is too long")
        .normalizeEmail(),

    body("message")
        .notEmpty()
        .withMessage("Message is required")
        .isLength({ min: 10 })
        .withMessage("Message must be at least 10 characters")
        .trim(),
];

module.exports = { validateContact };
