const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    reviewer_id: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
    },
    approve: {
      type: Boolean,
      default: false,
    },
    relation: {
      type: String,
      required: true,
      trim: true,
    },
    card_shape: {
      type: String,
      trim: true,
      default: "",
    },
    card_color: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Note", noteSchema);
