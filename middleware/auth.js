const VALID_TOKENS = new Map([
  ["viewer-token", { userId: "user-001", role: "viewer" }],
  ["operator-token", { userId: "user-002", role: "operator" }],
  ["admin-token", { userId: "user-003", role: "admin" }]
]);

function errorResponse(res, status, code, param, message) {
  return res.status(status).json({
    error: {
      code,
      param,
      message
    }
  });
}

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return errorResponse(
      res,
      401,
      "missing_auth_token",
      "authorization",
      "Authentication token is required."
    );
  }

  const token = authHeader.substring("Bearer ".length);
  const user = VALID_TOKENS.get(token);

  if (!user) {
    return errorResponse(
      res,
      401,
      "invalid_auth_token",
      "authorization",
      "Authentication token is invalid."
    );
  }

  req.user = user;
  next();
}

function requirePaymentRole(req, res, next) {
  const allowedRoles = ["operator", "admin"];

  if (!allowedRoles.includes(req.user.role)) {
    return errorResponse(
      res,
      403,
      "insufficient_role",
      "role",
      "User does not have permission to create payments."
    );
  }

  next();
}

module.exports = {
  authenticate,
  requirePaymentRole
};