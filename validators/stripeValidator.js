const { body , param } = require("express-validator");

const stripePaymentMethodIdRegex = /^pm_[a-zA-Z0-9]{10,}$/;
const stripePaymentIntentIdRegex = /^pi_[a-zA-Z0-9]{16,}$/;

exports.validateSetDefaultPaymentMethod = [
  body("payment_method_id")
    .notEmpty()
    .withMessage("payment_method_id is required")
    .matches(stripePaymentMethodIdRegex)
    .withMessage("Invalid payment_method_id format"),
];

exports.validateDeletePaymentMethod = [
  body("payment_method_id")
    .notEmpty()
    .withMessage("payment_method_id is required")
    .matches(stripePaymentMethodIdRegex)
    .withMessage("Invalid payment_method_id format"),
];

exports.validateAddPaymentMethod = [
  body("payment_method_id")
    .notEmpty()
    .withMessage("payment_method_id is required")
    .matches(stripePaymentMethodIdRegex)
    .withMessage("Invalid payment_method_id format"),
];

exports.validateCreatePaymentIntentMethod = [
  body("amount")
    .isInt({ gt: 0 })
    .withMessage("Amount must be a positive integer"),

  body("currency")
    .isString()
    .isLength({ min: 3, max: 3 })
    .withMessage("Currency must be a valid 3-letter code"),

  body("paymentMethodType")
    .notEmpty()
    .withMessage("PaymentMethodType is required")
    .equals("card")
    .withMessage("Only 'card' payment method is supported"),

  body("product_id")
    .notEmpty()
    .withMessage("Product ID is required")
    .matches(/^prod_[a-zA-Z0-9]+$/)
    .withMessage("Invalid Stripe product ID format"),
];

exports.validatePaymentStatusRequestMethod = [
  param("paymentIntentId")
    .notEmpty()
    .withMessage("Payment Intent ID is required")
    .isString()
    .withMessage("Payment Intent ID must be a string")
    .matches(stripePaymentIntentIdRegex)
    .withMessage("Invalid Payment Intent ID format"),
];

exports.validateGetPaymentMethods = [];
