const stripe = require("../config/stripe");

const createStripeCustomer = async (user) => {
  if (!user.customer_id) {
    const fullName =
      (user.first_name?.trim() || "") + " " + (user.last_name?.trim() || "");

    const stripeCustomer = await stripe.customers.create({
      email: user.email,
      name: fullName.trim() || user.email,
      phone: user.phone,
    });

    user.customer_id = stripeCustomer.id;
    await user.save();
  }

  return user;
};

module.exports = createStripeCustomer;
