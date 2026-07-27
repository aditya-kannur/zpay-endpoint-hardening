const requestWindows = new Map();

const MAX_REQUESTS = 50;
const WINDOW_MS = 60 * 1000;

function rateLimiter(req, res, next) {
  const userId = req.user.userId;
  const now = Date.now();

  let record = requestWindows.get(userId);

  if (!record || now >= record.resetAt) {
    record = {
      count: 0,
      resetAt: now + WINDOW_MS
    };

    requestWindows.set(userId, record);
  }

  record.count += 1;

  if (record.count > MAX_REQUESTS) {
    const retryAfterSeconds = Math.ceil(
      (record.resetAt - now) / 1000
    );

    res.set("Retry-After", String(retryAfterSeconds));

    return res.status(429).json({
      error: {
        code: "rate_limit_exceeded",
        param: "user",
        message: "Maximum of 50 requests per minute exceeded."
      }
    });
  }

  next();
}

module.exports = rateLimiter;