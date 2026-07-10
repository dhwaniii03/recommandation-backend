const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth");
const {
  getPaymentMethods,
  setDefaultPaymentMethod,
  deletePaymentMethod,
  addPaymentMethod,
  createPaymentIntent,
  getPaymentStatus,
  getStripeProduct,
} = require("../controllers/stripeController");
const {
  validateGetPaymentMethods,
  validateSetDefaultPaymentMethod,
  validateDeletePaymentMethod,
  validateAddPaymentMethod,
  validateCreatePaymentIntentMethod,
  validatePaymentStatusRequestMethod,
} = require("../validators/stripeValidator");

const validateRequest = require("../middlewares/handleValidation");
const { paymentLimiter } = require("../middlewares/rateLimiter");

router.post(
  "/add-payment-method",
  authMiddleware,
  paymentLimiter,
  validateAddPaymentMethod,
  validateRequest,
  addPaymentMethod
);

router.get(
  "/payment-methods",
  authMiddleware,
  paymentLimiter,
  validateGetPaymentMethods,
  validateRequest,
  getPaymentMethods
);

router.post(
  "/set-default-payment-method",
  authMiddleware,
  paymentLimiter,
  validateSetDefaultPaymentMethod,
  validateRequest,
  setDefaultPaymentMethod
);

router.delete(
  "/payment-method",
  authMiddleware,
  paymentLimiter,
  validateDeletePaymentMethod,
  validateRequest,
  deletePaymentMethod
);

router.post(
  "/create-payment-intent",
  authMiddleware,
  paymentLimiter,
  validateCreatePaymentIntentMethod,
  validateRequest,
  createPaymentIntent
);

router.get(
  "/payment-status/:paymentIntentId",
  authMiddleware,
  validatePaymentStatusRequestMethod,
  validateRequest,
  getPaymentStatus
);

router.get("/products", authMiddleware, getStripeProduct);

module.exports = router;
