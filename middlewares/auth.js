const jwt = require("jsonwebtoken");
const apiResponse = require("../helpers/apiResponse");

module.exports = (req, res, next) => {
  const authHeader = req.header("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer "))
    return apiResponse.unauthorizedResponse(res, "Access Denied");

  const token = authHeader.split(" ")[1];

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    req.user = verified;
    next();
  } catch (error) {
    return apiResponse.unauthorizedResponse(res, "Invalid Token");
  }
};
