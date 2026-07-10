const twilio = require("twilio");
const apiResponse = require("../helpers/apiResponse");
require("dotenv").config();
const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

const sendPhoneVerificationOTP = async (res, phone) => {
  try {
    await client.verify.v2
      .services(process.env.TWILIO_VERIFY_SERVICE_SID)
      .verifications.create({ to: phone, channel: "sms" });

    return { success: true };
  } catch (error) {
    console.error("Twilio OTP Error:", error);

    const message = error?.message || "Failed to send phone verification code";
    return apiResponse.validationErrorWithData(
      res,
      "Phone verification error",
      [
        {
          type: "field",
          value: phone,
          msg: message,
          path: "phone",
          location: "body",
        },
      ]
    );
  }
};

const verifyPhoneOTP = async (res, phone, otp) => {
  try {
    const verifyCheck = await client.verify.v2
      .services(process.env.TWILIO_VERIFY_SERVICE_SID)
      .verificationChecks.create({ to: phone, code: otp });

    if (verifyCheck.status !== "approved") {
      return apiResponse.validationErrorWithData(
        res,
        "OTP Verification Failed",
        [
          {
            type: "field",
            value: otp,
            msg: "Invalid or expired OTP.",
            path: "otp",
            location: "body",
          },
        ]
      );
    }

    return { success: true };
  } catch (error) {
    console.error("Twilio OTP Verify Error:", error);

    const message = error?.message || "Could not verify OTP.";
    return apiResponse.validationErrorWithData(res, "OTP Verification Error", [
      {
        type: "field",
        value: otp,
        msg: message,
        path: "otp",
        location: "body",
      },
    ]);
  }
};

module.exports = {
  sendPhoneVerificationOTP,
  verifyPhoneOTP,
};
