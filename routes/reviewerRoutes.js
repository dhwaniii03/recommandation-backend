const express = require("express");
const {
  validateAddRecommendation,
} = require("../validators/ReviewerValidator");
const {
  addRecommendation,
  deleteRecommendation,
} = require("../controllers/reviewerController");
const authMiddleware = require("../middlewares/auth");
const router = express.Router();
const handleReviewerImageUpload = require("../middlewares/handleReviewerImageUpload");

// router.post("/login", validateSendOtp, sendReviewerOtp);
// router.post("/verify-otp", validateVerifyOtp, verifyReviewerOtp);
router.post(
  "/add-recommendation",
  authMiddleware,
  handleReviewerImageUpload,
  validateAddRecommendation,
  addRecommendation
);
router.delete("/recommendation/:id", authMiddleware, deleteRecommendation);
// router.post(
//   "/resend-reviewer-otp",
//   validateResendReviewerOtp,
//   validateRequest,
//   resendReviewerOtp
// );

module.exports = router;
