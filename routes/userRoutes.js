const express = require("express");
const {
  register,
  login,
  verifyUser,
  verifyLoginOTP,
  getUserDetails,
  requestForgotPassword,
  verifyForgotOtp,
  resetPassword,
  resendOtp,
  getShareableLink,
  getUserFullName,
  subscribeEmail,
} = require("../controllers/authController");
const { registerLimiter, loginLimiter } = require("../middlewares/rateLimiter");
const {
  validateUser,
  validateLogin,
  verifyUserValidation,
  validateVerifyLoginOTP,
  validateForgotPasswordRequest,
  validateVerifyForgotOTP,
  validateResetPassword,
  validateResendOtp,
  validateSubscription,
} = require("../validators/authValidator");
const auth = require("../middlewares/auth");
const validateRequest = require("../middlewares/handleValidation");
const multer = require("multer");
const apiResponse = require("../helpers/apiResponse");
const upload = require("../middlewares/upload");

const router = express.Router();
const handleMulter = (req, res, next) => {
  upload.fields([
    { name: "profile_image", maxCount: 1 },
    // { name: "background_image", maxCount: 1 },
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

router.post(
  "/registerUser",
  registerLimiter,
  validateUser,
  register
);
router.post("/login", loginLimiter, validateLogin, login);
router.post("/verify", verifyUserValidation, verifyUser);
router.post("/verifyLoginOTP", validateVerifyLoginOTP, verifyLoginOTP);
router.get("/getUser", auth, getUserDetails);
router.post(
  "/request-forgot-password",
  validateForgotPasswordRequest,
  requestForgotPassword
);
router.post(
  "/verify-forgot-password-otp",
  validateVerifyForgotOTP,
  verifyForgotOtp
);
router.post("/reset-password", validateResetPassword, resetPassword);
router.post("/resend-otp", validateResendOtp, resendOtp);
router.get("/shareable-link", auth, getShareableLink);
router.get("/get-user/:encodedUserId", auth, getUserFullName);
router.post(
  "/subscribe",
  validateSubscription,
  validateRequest,
  subscribeEmail
);

module.exports = router;
