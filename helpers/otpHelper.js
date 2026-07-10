const crypto = require("crypto");
const nodemailer = require("nodemailer");
const twilio = require("twilio");
const Otp = require("../models/Otp");

const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const generateOtp = () => Math.floor(1000 + Math.random() * 9000).toString();

const generateToken = () => crypto.randomBytes(32).toString("hex");

const saveOtpAndToken = async (userId, type) => {
  const otpCode = generateOtp();
  const token = generateToken();
  
  await Otp.findOneAndUpdate(
    { userId, type },
    { otp: otpCode, token, expiresAt: new Date(Date.now() + 3600000) },
    { upsert: true, new: true }
  );

  return { otpCode, token };
};

const sendOtpByEmail = async (email, token) => {
  const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Verify Your Email",
    text: `Click the link to verify your email: ${verificationLink}`,
    html: `<p>Click the link to verify your email:</p><p><a href="${verificationLink}">${verificationLink}</a></p>`,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent:", info.response);
  } catch (error) {
    console.error("Error sending email:", error);
  }
};

const sendOtpBySms = async (phone, otpCode) => {
  await twilioClient.messages.create({
    to: phone,
    from: process.env.TWILIO_PHONE_NUMBER,
    body: `Your OTP is ${otpCode}`,
  });
};

module.exports = { saveOtpAndToken, sendOtpByEmail, sendOtpBySms };
