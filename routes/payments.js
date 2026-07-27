const express = require("express");

const router = express.Router();

/*
 * Mock transaction storage.
 * In production this would be a database.
 */
const processedTransactions = new Map();

/*
 * Idempotency cache.
 *
 * key -> {
 *   amount,
 *   response
 * }
 */
const idempotencyCache = new Map();

function errorResponse(res, status, code, param, message) {
  return res.status(status).json({
    error: {
      code,
      param,
      message
    }
  });
}

function createPayment({ transactionRef, amount, userId }) {
  /*
   * Mock payment creation.
   * A real implementation would call a payment provider/database.
   */
  const payment = {
    payment_id: `pay_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 8)}`,
    transaction_ref: transactionRef,
    amount,
    currency: "INR",
    status: "created",
    user_id: userId
  };

  processedTransactions.set(transactionRef, payment);

  return payment;
}

router.post("/v1/payments", (req, res) => {
  const body = req.body || {};

  const {
    transaction_ref: transactionRef,
    amount,
    amount_inr: amountInr
  } = body;

  /*
   * v2: remove amount_inr fallback
   *
   * Backward compatibility:
   * - amount takes priority when both are supplied
   * - amount_inr is used only when amount is absent
   */
  const finalAmount =
    amount !== undefined ? amount : amountInr;

  // Requirement: amount is required.
  if (finalAmount === undefined || finalAmount === null) {
    return errorResponse(
      res,
      400,
      "missing_amount",
      "amount",
      "The amount field is required."
    );
  }

  // Validate that amount is a usable number.
  if (
    typeof finalAmount !== "number" ||
    !Number.isFinite(finalAmount) ||
    finalAmount <= 0
  ) {
    return errorResponse(
      res,
      400,
      "invalid_amount",
      "amount",
      "The amount must be a positive number."
    );
  }

  // Requirement: maximum payment amount is ₹1,00,000.
  if (finalAmount > 100000) {
    return errorResponse(
      res,
      422,
      "amount_exceeds_limit",
      "amount",
      "The amount cannot exceed ₹1,00,000."
    );
  }

  // transaction_ref is required for transaction-level duplicate detection.
  if (!transactionRef) {
    return errorResponse(
      res,
      400,
      "missing_transaction_ref",
      "transaction_ref",
      "The transaction_ref field is required."
    );
  }

  /*
   * Idempotency handling.
   */
  const idempotencyKey = req.get("Idempotency-Key");

  if (idempotencyKey) {
    const cached = idempotencyCache.get(idempotencyKey);

    if (cached) {
      /*
       * Same idempotency key with a different amount is unsafe.
       */
      if (cached.amount !== finalAmount) {
        return errorResponse(
          res,
          400,
          "idempotency_key_reused",
          "amount",
          "The Idempotency-Key was already used with a different amount."
        );
      }

      /*
       * Same key + same amount:
       * return the original response without creating another payment.
       */
      return res.status(200).json(cached.response);
    }
  }

  /*
   * Transaction-level duplicate protection.
   */
  if (processedTransactions.has(transactionRef)) {
    return errorResponse(
      res,
      409,
      "transaction_already_processed",
      "transaction_ref",
      "This transaction_ref has already been processed."
    );
  }

  /*
   * Create the payment exactly once.
   */
  const payment = createPayment({
    transactionRef,
    amount: finalAmount,
    userId: req.user.userId
  });

  const response = {
    message: "Payment created successfully.",
    payment
  };

  /*
   * Store the result only after successful payment creation.
   */
  if (idempotencyKey) {
    idempotencyCache.set(idempotencyKey, {
      amount: finalAmount,
      response
    });
  }

  return res.status(201).json(response);
});

module.exports = router;