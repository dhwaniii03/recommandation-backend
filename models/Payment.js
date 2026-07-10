const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    currency: {
      type: String,
      required: true,
    },
    paymentMethodType: {
      type: String,
      enum: ["card", "bank", "au_becs_debit"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    productId: {
      type: String,
      required: true,
    },
    paymentIntentId: {
      type: String,
      required: true,
    },
    stripePaymentMethodId: {
      type: String,
      required: true,
    },
    customer_id: { type: String, default: "", required: true },
    status: {
      type: String,
      enum: ["succeeded", "failed", "pending", "canceled", "paid"],
      required: true,
    },
    reason: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Payment", paymentSchema);
