const express = require("express");

const {
  authenticate,
  requirePaymentRole
} = require("./middleware/auth");

const rateLimiter = require("./middleware/rateLimiter");
const paymentRoutes = require("./routes/payments");

const app = express();

app.use(express.json());

/*
 * Authentication happens first.
 * Rate limiting is then applied per authenticated user.
 * Role authorization follows.
 */
app.use(
  "/v1/payments",
  authenticate,
  rateLimiter,
  requirePaymentRole
);

app.use(paymentRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: {
      code: "not_found",
      param: "route",
      message: "The requested endpoint does not exist."
    }
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`ZPay API running on http://localhost:${PORT}`);
});

module.exports = app;