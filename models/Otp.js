const mongoose = require("mongoose");

const otpSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    otp: { type: String, default: "" },
    token: { type: String },
    type: {
      type: String,
      enum: [
        "email",
        "phone",
        "forgot_password",
        "phone_login",
        "reviewer_phone_login",
        "reviewer_email_login",
      ],
      required: true,
    },
    expiresAt: { type: Date, default: () => Date.now() + 120000 },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Otp", otpSchema);
