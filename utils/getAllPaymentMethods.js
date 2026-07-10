const stripe = require("../config/stripe");

const getAllPaymentMethods = async (customerId) => {
  const customer = await stripe.customers.retrieve(customerId);
  const defaultPaymentMethodId =
    customer.invoice_settings?.default_payment_method;
  let allPaymentMethods = [];
  let hasMore = true;
  let startingAfter = null;

  while (hasMore) {
    const response = await stripe.paymentMethods.list({
      customer: customerId,
      type: "card",
      limit: 100,
      ...(startingAfter && { starting_after: startingAfter }),
    });

    const methodsWithFlag = response.data.map((method) => ({
      ...method,
      isDefaultPaymentMethod: method.id === defaultPaymentMethodId,
    }));

    allPaymentMethods = allPaymentMethods.concat(methodsWithFlag);
    hasMore = response.has_more;

    if (response.data.length > 0) {
      startingAfter = response.data[response.data.length - 1].id;
    } else {
      break;
    }
  }

  return allPaymentMethods;
};

module.exports = getAllPaymentMethods;
