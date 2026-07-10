const express = require("express");
const auth = require("../middlewares/auth");
const {
  getAllRecommendations,
  getMyApprovedRecommendations,
  updateRecommendationStatus,
  checkReviewEligibility,
  getRecommendationByUsername,
  updateNoteShapeColor,
} = require("../controllers/reviewerController");
const {
  updateApprovalValidator,
  validateUserName,
  validateUpdateNote,
} = require("../validators/ReviewerValidator");
const validateRequest = require("../middlewares/handleValidation");
const router = express.Router();

router.get("/get-all-recommendation", auth, getAllRecommendations);
router.get("/get-user-recommendations", auth, getMyApprovedRecommendations);
router.put(
  "/:id/approval",
  auth,
  updateApprovalValidator,
  validateRequest,
  updateRecommendationStatus
);
router.get(
  "/check-review-eligibility/:encodedUserId",
  auth,
  checkReviewEligibility
);
router.get(
  "/get-recommendation-by-username",
  validateUserName,
  validateRequest,
  getRecommendationByUsername
);

router.post(
  "/updatenote-shapecolor",
  auth,
  validateUpdateNote,
  validateRequest,
  updateNoteShapeColor
);
module.exports = router;
