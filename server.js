const express = require("express");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const helmet = require("helmet");
const apiResponse = require("./helpers/apiResponse");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("./swagger.json");
const authRoutes = require("./routes/userRoutes");
const settingRoutes = require("./routes/settingRoutes");
const stripeRoutes = require("./routes/stripeRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const paymentRoutesRaw = require("./routes/paymentRoutesRaw");
const reviewerRoutes = require("./routes/reviewerRoutes");
const recommendationRoutes = require("./routes/recommendationRoutes");
const contactRoutes = require("./routes/contactRoutes");
const path = require("path");
dotenv.config();
connectDB();

const app = express();
app.use("/api/stripehook/", paymentRoutesRaw);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(helmet());

app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return apiResponse.errorResponse(res, "Invalid JSON format", 400);
  }
  next();
});
app.use(
  "/uploads",
  (req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    next();
  },
  express.static(path.join(__dirname, "uploads"))
);

app.use("/api/auth", authRoutes);
app.use("/api/settings", settingRoutes);
app.use("/api/stripe", stripeRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/reviewer", reviewerRoutes);
app.use("/api/recommendation", recommendationRoutes);
app.use("/api/contact", contactRoutes);

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`✅ Server running on ${PORT}`);
});
