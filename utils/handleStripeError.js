const apiResponse = require("../helpers/apiResponse");

const handleStripeError = async (
  err,
  res,
  fallbackMessage = "Something went wrong with Stripe"
) => {
  if (err && err.type) {
    switch (err.type) {
      case "StripeCardError":
        return apiResponse.errorResponse(res, "Card was declined.");
      case "StripeInvalidRequestError":
        return apiResponse.errorResponse(
          res,
          err.message || "Invalid request to Stripe"
        );
      case "StripeAPIError":
        return apiResponse.errorResponse(
          res,
          "Stripe internal error. Try again later."
        );
      case "StripeConnectionError":
        return apiResponse.errorResponse(
          res,
          "Network error while connecting to Stripe."
        );
      case "StripeAuthenticationError":
        return apiResponse.errorResponse(res, "Stripe authentication failed.");
      case "StripeRateLimitError":
        return apiResponse.errorResponse(
          res,
          "Too many requests to Stripe. Try again later."
        );
      default:
        break;
    }
  }

  return apiResponse.errorResponse(res, fallbackMessage);
};

module.exports = handleStripeError;
