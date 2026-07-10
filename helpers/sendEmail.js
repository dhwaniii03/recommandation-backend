// const nodemailer = require("nodemailer");
// const transporter = nodemailer.createTransport({
//   service: "gmail",
//   auth: {
//     user: process.env.EMAIL_USER,
//     pass: process.env.EMAIL_PASS,
//   },
// });

// exports.sendVerificationEmail = async (email, token) => {
//   const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;

//   const mailOptions = {
//     from: process.env.EMAIL_USER,
//     to: email,
//     subject: "Email Verification",
//     html: `<p>Click the link to verify your email: <a href="${verificationLink}">${verificationLink}</a></p>`,
//   };

//   try {
//     const response = await transporter.sendMail(mailOptions);
//     console.log("Verification email sent:", response);
//   } catch (error) {
//     console.error("Failed to send verification email:", error);
//   }
// };

// exports.sendOtpOnEmail = async (email, otp , subject) => {
//   const mailOptions = {
//     from: process.env.EMAIL_USER,
//     to: email,
//     subject: subject,
//     html: `Your OTP code is ${otp}`,
//   };

//   try {
//     const response = await transporter.sendMail(mailOptions);
//     console.log("email resp:->", response);
//   } catch (error) {
//     console.log("email err:->", error);
//   }
// };
const ejs = require("ejs");
const path = require("path");
const sgMail = require("@sendgrid/mail");
require("dotenv").config();

sgMail.setApiKey(process.env.SENDGRID_API_KEY);
exports.sendVerificationEmail = async (
  email,
  token,
  review = false,
  customUserId = ""
) => {
  let redirectUrl = `${process.env.FRONTEND_URL}/login`;

  if (review === true && customUserId) {
    redirectUrl = `${process.env.FRONTEND_URL}/register/${customUserId}`;
  }

  const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${token}&redirect=${redirectUrl}`;
  const templatePath = path.join(__dirname, "../views/emails/verifyEmail.ejs");
  const html = await ejs.renderFile(templatePath, {
    verificationLink,
    year: new Date().getFullYear(),
  });

  const msg = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Email Verification",
    html,
  };

  try {
    const response = await sgMail.send(msg);
    console.log(
      "Verification email sent:",
      response[0]?.statusCode || "Success"
    );
  } catch (error) {
    console.error(
      "Failed to send verification email:",
      error.response?.body || error.message
    );
  }
};

exports.sendOtpOnEmail = async (email, otp, subject, type = "default") => {
  try {
    const templatePath = path.join(
      __dirname,
      "../views/emails/otpTemplate.ejs"
    );
    const emailContent = getEmailContentByType(type);
    const html = await ejs.renderFile(templatePath, {
      email,
      otp,
      ...emailContent,
      year: new Date().getFullYear(),
    });
    const msg = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: subject,
      html,
    };
    const response = await sgMail.send(msg);
    console.log("OTP email sent:", response[0]?.statusCode || "Success");
  } catch (error) {
    console.error(
      "Failed to send OTP email:",
      error.response?.body || error.message
    );
  }
};

function getEmailContentByType(type) {
  switch (type) {
    case "forgot-password":
      return {
        heading: "Reset Your Password",
        message:
          "You requested to reset your password. Please use the OTP below to continue:",
      };
    case "reviewer-login":
      return {
        heading: "Login OTP for Reviewer",
        message:
          "Use the OTP below to complete your reviewer login. This step ensures secure access to your account:",
      };
    default:
      return {
        heading: "Verification Code",
        message: "Use the OTP below to verification",
      };
  }
}
