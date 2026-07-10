const rateLimit = require("express-rate-limit");
const apiResponse = require("../helpers/apiResponse");

const registerLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 5,
  handler: (req, res) => {
    return apiResponse.errorResponse(
      res,
      "Too many requests, please try again later"
    );
  },
});

const loginLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 5,
  handler: (req, res) => {
    return apiResponse.errorResponse(
      res,
      "Too many login attempts. Please try again later.",
      429
    );
  },
});

const profileLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 10,
  message: {
    status: 0,
    message: "Too many profile updates, please try again later.",
  },
});

const paymentLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 10,
  message: {
    status: 429,
    message: "Too many requests, please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  registerLimiter,
  loginLimiter,
  profileLimiter,
  paymentLimiter,
};
