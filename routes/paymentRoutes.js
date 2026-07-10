const express = require("express");
const authMiddleware = require("../middlewares/auth");
const {
  getPremiumStatus,
  getPaymentHistory,
} = require("../controllers/stripeController");
const router = express.Router();

router.get("/get-premium", authMiddleware, getPremiumStatus);
router.get("/user/payment-history", authMiddleware, getPaymentHistory);

module.exports = router;
