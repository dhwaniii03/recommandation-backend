const twilio = require("twilio");
require("dotenv").config();

const twilioClient  = twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);

exports.sendOtpSms = async (phone, otp) => {
  await twilioClient.messages.create({
    to: phone,
    from: process.env.TWILIO_PHONE_NUMBER,
    body: `Your OTP code is ${otp}`,
  });
};
