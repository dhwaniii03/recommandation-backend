const express = require("express");
const router = express.Router();
const settingsController = require("../controllers/settingController");
const authMiddleware = require("../middlewares/auth");
const upload = require("../middlewares/upload");
const { validateUpdateProfile } = require("../validators/authValidator");
const handleValidation = require("../middlewares/handleValidation");
const multer = require("multer");
const apiResponse = require("../helpers/apiResponse");
const { profileLimiter } = require("../middlewares/rateLimiter");

const handleMulter = (req, res, next) => {
  upload.fields([
    { name: "profile_image", maxCount: 1 },
    { name: "background_image", maxCount: 1 },
  ])(req, res, function (err) {
    if (err instanceof multer.MulterError) {
      let customMessage = err.message;

      if (err.code === "LIMIT_FILE_SIZE") {
        customMessage = "File too large. Max allowed size is 1MB.";
      }

      return apiResponse.errorResponseWithData(res, customMessage, []);
    } else if (err) {
      return apiResponse.errorResponseWithData(
        res,
        err.message || "File upload error"
      );
    }
    next();
  });
};

router.put(
  "/update-profile",
  authMiddleware,
  profileLimiter,
  handleMulter,
  validateUpdateProfile,
  handleValidation,
  settingsController.updateProfile
);

router.delete(
  "/remove-profile-image",
  authMiddleware,
  settingsController.removeProfileImage
);

router.delete(
  "/remove-background-image",
  authMiddleware,
  settingsController.removeBackgroundImage
);
module.exports = router;
