const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, auto: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
    user_name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    first_name: { type: String, trim: true, default: "" },
    last_name: { type: String, trim: true, default: "" },
    profile_image: { type: String, default: "" },
    background_image: { type: String, default: "" },
    email_verified: { type: Boolean, default: false },
    phone_verified: { type: Boolean, default: false },
    premium: { type: Boolean, default: true },
    customer_id: { type: String, default: "" },
    card_shape: { type: String, trim: true, default: "" },
    card_color: { type: String, trim: true, default: "" },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", UserSchema);
