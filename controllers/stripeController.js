const apiResponse = require("../helpers/apiResponse");
const stripe = require("../config/stripe");
const handleStripeError = require("../utils/handleStripeError");
const User = require("../models/User");
const Payment = require("../models/Payment");
const getAllPaymentMethods = require("../utils/getAllPaymentMethods");

const getCustomerIdByUserId = async (userId) => {
  const user = await User.findById(userId);
  if (!user || !user.customer_id) {
    throw new Error("Stripe customer ID not found");
  }
  return user.customer_id;
};

const getDefaultPaymentMethod = async (customerId) => {
  const customer = await stripe.customers.retrieve(customerId);
  const defaultMethod = customer?.invoice_settings?.default_payment_method;
  if (!defaultMethod) {
    throw new Error("Default payment method not found for this customer");
  }
  return defaultMethod;
};

const getStripeProduct = async (productId) => {
  const product = await stripe.products.retrieve(productId);
  if (!product) {
    throw new Error("Stripe Product not found");
  }
  return product;
};

// exports.addPaymentMethod = async (req, res) => {
//   try {
//     const { payment_method_id } = req.body;
//     const userId = req.user.id;

//     const customer_id = await getCustomerIdByUserId(userId);

//     await stripe.paymentMethods.attach(payment_method_id, {
//       customer: customer_id,
//     });

//     await stripe.customers.update(customer_id, {
//       invoice_settings: {
//         default_payment_method: payment_method_id,
//       },
//     });

//     return apiResponse.successResponse(
//       res,
//       "Payment method added successfully"
//     );
//   } catch (err) {
//     return handleStripeError(
//       err,
//       res,
//       err.message || "Failed to add payment method"
//     );
//   }
// };

exports.addPaymentMethod = async (req, res) => {
  try {
    const { payment_method_id } = req.body;
    const userId = req.user.id;

    const customer_id = await getCustomerIdByUserId(userId);

    const newMethod = await stripe.paymentMethods.retrieve(payment_method_id);
    const newFingerprint = newMethod.card?.fingerprint;

    if (!newFingerprint) {
      return apiResponse.validationErrorWithData(res, "Invalid card details", [
        { field: "payment_method_id", message: "Card fingerprint not found." },
      ]);
    }

    const existingMethods = await stripe.paymentMethods.list({
      customer: customer_id,
      type: "card",
    });

    const duplicate = existingMethods.data.find(
      (method) => method.card?.fingerprint === newFingerprint
    );

    if (duplicate) {
      return apiResponse.validationErrorWithData(
        res,
        "This card is already added.",
        [{ field: "card", message: "Duplicate Card" }]
      );
    }

    await stripe.paymentMethods.attach(payment_method_id, {
      customer: customer_id,
    });

    await stripe.customers.update(customer_id, {
      invoice_settings: {
        default_payment_method: payment_method_id,
      },
    });

    return apiResponse.successResponse(
      res,
      "Payment method added successfully"
    );
  } catch (err) {
    return handleStripeError(
      err,
      res,
      err.message || "Failed to add payment method"
    );
  }
};

exports.getPaymentMethods = async (req, res) => {
  try {
    const customer_id = await getCustomerIdByUserId(req.user.id);

    const paymentMethods = await getAllPaymentMethods(customer_id);

    return apiResponse.successResponseWithData(
      res,
      "Payment methods fetched",
      paymentMethods
    );
  } catch (err) {
    return handleStripeError(
      err,
      res,
      err.message || "Failed to fetch payment methods"
    );
  }
};

exports.setDefaultPaymentMethod = async (req, res) => {
  try {
    const customer_id = await getCustomerIdByUserId(req.user.id);
    const { payment_method_id } = req.body;

    await stripe.customers.update(customer_id, {
      invoice_settings: {
        default_payment_method: payment_method_id,
      },
    });

    return apiResponse.successResponse(res, "Default payment method updated");
  } catch (err) {
    return handleStripeError(
      err,
      res,
      err.message || "Failed to update default method"
    );
  }
};

exports.deletePaymentMethod = async (req, res) => {
  try {
    const { payment_method_id } = req.body;
    const customer_id = await getCustomerIdByUserId(req.user.id);

    const paymentMethod = await stripe.paymentMethods.retrieve(
      payment_method_id
    );

    if (paymentMethod.customer !== customer_id) {
      return apiResponse.unauthorizedResponse(
        res,
        "Unauthorized to delete this payment method"
      );
    }

    const detached = await stripe.paymentMethods.detach(payment_method_id);

    return apiResponse.successResponseWithData(
      res,
      "Payment method deleted",
      detached
    );
  } catch (err) {
    return handleStripeError(
      err,
      res,
      err.message || "Failed to delete payment method"
    );
  }
};

// exports.createPaymentIntent = async (req, res) => {
//   try {
//     const { amount, currency, payment_method_id, paymentMethodType } = req.body;

//     const customer_id = await getCustomerIdByUserId(req.user.id);

//     const totalAmount = Math.round(amount * 100);

//     const paymentIntent = await stripe.paymentIntents.create({
//       amount: totalAmount,
//       currency,
//       customer: customer_id,
//       payment_method: payment_method_id,
//       payment_method_types: [paymentMethodType],
//       confirm: true,
//       return_url: "http://localhost:5173/payment-status",
//       metadata: {
//         userId: req.user.id,
//       },
//     });

//     const savedPayment = await Payment.create({
//       userId: req.user.id,
//       currency,
//       paymentMethodType,
//       amount: totalAmount,
//       paymentIntentId: paymentIntent.id,
//       stripePaymentMethodId: payment_method_id,
//       customer_id: customer_id,
//       status: "pending",
//     });

//     return apiResponse.successResponseWithData(
//       res,
//       "Payment Intent created successfully",
//       {
//         client_secret: paymentIntent.client_secret,
//         id: paymentIntent.id,
//         paymentId: savedPayment._id,
//       }
//     );
//   } catch (err) {

//     return handleStripeError(err, res, "Failed to create payment intent");
//   }
// };

exports.createPaymentIntent = async (req, res) => {
  try {
    const { amount, currency, paymentMethodType, product_id } = req.body;

    const customer_id = await getCustomerIdByUserId(req.user.id);

    const payment_method_id = await getDefaultPaymentMethod(customer_id);

    await getStripeProduct(product_id);

    const totalAmount = Math.round(amount * 100);

    const paymentIntent = await stripe.paymentIntents.create({
      amount: totalAmount,
      currency,
      customer: customer_id,
      payment_method: payment_method_id,
      payment_method_types: [paymentMethodType],
      confirm: true,
      off_session: true,
      return_url: "http://localhost:5173/payment-status",
      metadata: {
        userId: req.user.id,
        productId: product_id,
      },
    });

    const savedPayment = await Payment.create({
      userId: req.user.id,
      currency,
      paymentMethodType,
      amount: totalAmount,
      productId: product_id,
      paymentIntentId: paymentIntent.id,
      stripePaymentMethodId: payment_method_id,
      customer_id,
      status: "pending",
    });

    return apiResponse.successResponseWithData(
      res,
      "Payment Intent created successfully",
      {
        client_secret: paymentIntent.client_secret,
        id: paymentIntent.id,
        paymentId: savedPayment._id,
      }
    );
  } catch (err) {
    if (
      err?.type === "StripeCardError" &&
      err?.raw &&
      err?.raw?.payment_intent &&
      err?.raw?.payment_intent.status === "requires_action"
    ) {
      return apiResponse.successResponseWithData(res, "Action required", {
        required_action: true,
        client_secret: err.raw.payment_intent.client_secret,
        payment_intent_id: err.raw.payment_intent.id,
      });
    }
    return handleStripeError(
      err,
      res,
      err.message || "Failed to create payment intent"
    );
  }
};

exports.stripeWebhookHandler = async (req, res) => {
  const sig = req.headers["stripe-signature"];

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    return apiResponse.errorResponse(res, "Invalid Stripe webhook signature");
  }

  const paymentIntent = event.data.object;

  try {
    switch (event.type) {
      case "payment_intent.succeeded":
        await Payment.findOneAndUpdate(
          { paymentIntentId: paymentIntent.id },
          { status: "succeeded", reason: "Payment completed successfully" }
        );
        const userId = paymentIntent.metadata?.userId;
        if (userId) {
          await User.findByIdAndUpdate(userId, { premium: true });
        }
        break;

      case "payment_intent.payment_failed":
        await Payment.findOneAndUpdate(
          { paymentIntentId: paymentIntent.id },
          {
            status: "failed",
            reason:
              paymentIntent?.last_payment_error?.message ||
              "Payment failed. Unknown reason.",
          }
        );
        break;

      case "payment_intent.canceled":
        await Payment.findOneAndUpdate(
          { paymentIntentId: paymentIntent.id },
          {
            status: "canceled",
            reason: "Payment was canceled by user or system",
          }
        );
        break;

      default:
        console.log(`Unhandled event type ${event.type}`);
        break;
    }

    return apiResponse.successResponse(res, "Webhook processed successfully");
  } catch (error) {
    return apiResponse.errorResponse(res, "Webhook processing failed");
  }
};

exports.getPaymentStatus = async (req, res) => {
  try {
    const paymentIntentId = req.params.paymentIntentId;
    const customer_id = await getCustomerIdByUserId(req.user.id);

    const payment = await Payment.findOne({ paymentIntentId });

    if (!payment) {
      return apiResponse.errorResponse(res, "Payment not found", 404);
    }

    if (payment.customer_id !== customer_id) {
      return apiResponse.errorResponse(res, "Unauthorized access", 403);
    }

    const readableAmount = (payment.amount / 100).toFixed(2);
    return apiResponse.successResponseWithData(res, "Payment status fetched", {
      status: payment.status,
      amount: readableAmount,
      currency: payment.currency,
      paymentIntentId: payment.paymentIntentId,
      paymentMethodType: payment.paymentMethodType,
    });
  } catch (err) {
    return apiResponse.errorResponse(
      res,
      err.message || "Something went wrong",
      500
    );
  }
};

exports.getStripeProduct = async (req, res) => {
  try {
    const products = await stripe.products.list({
      active: true,
      limit: 10,
    });

    const prices = await stripe.prices.list({
      active: true,
      limit: 10,
    });

    const filteredProduct = products.data.find(
      (product) =>
        product.name === "Monthly-Subscription" &&
        product.metadata?.["Project"] === "Praise-Profile"
    );

    if (!filteredProduct) {
      return apiResponse.successResponseWithData(
        res,
        "No matching product found",
        []
      );
    }

    const price = prices.data.find((p) => p.product === filteredProduct.id);

    const productData = {
      name: filteredProduct.name,
      product_id: filteredProduct.id,
      description: filteredProduct.description,
      image: filteredProduct.images?.[0],
      price: price?.unit_amount,
      currency: price?.currency,
      price_id: price?.id,
    };

    return apiResponse.successResponseWithData(res, "Product List", [
      productData,
    ]);
  } catch (error) {
    return apiResponse.errorResponse(
      res,
      error.message || "Failed to fetch product"
    );
  }
};

exports.getPremiumStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("premium");

    if (!user) {
      return apiResponse.errorResponse(res, "User not found", 404);
    }

    return apiResponse.successResponseWithData(res, "Premium status fetched", {
      premium: user.premium,
    });
  } catch (err) {
    console.error("Error in getPremiumStatus:", err);
    return apiResponse.errorResponse(res, "Something went wrong");
  }
};

exports.getPaymentHistory = async (req, res) => {
  try {
    const userId = req.user.id;

    const payments = await Payment.find({ userId })
      .populate("userId", "email")
      .sort({ createdAt: -1 });

    const formatDate = (date) =>
      new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }).format(new Date(date));

    const formattedPayments = await Promise.all(
      payments.map(async (payment) => {
        const product = await getStripeProduct(payment.productId);
        return {
          transactionId: payment.paymentIntentId,
          subscriptionPlan: product?.name || "N/A",
          subscriptionType: product?.type || "N/A",
          transactionDate: formatDate(payment.createdAt),
          billedAmount: (payment.amount / 100).toFixed(2),
          emailId: payment.userId.email,
        };
      })
    );

    return apiResponse.successResponseWithData(
      res,
      "Payment history fetched successfully",
      formattedPayments
    );
  } catch (error) {
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};
