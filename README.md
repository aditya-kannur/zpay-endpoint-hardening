# ZPay Endpoint Hardening

A simple Express.js implementation of a hardened payment endpoint:

POST /v1/payments

The implementation demonstrates:

- Structured HTTP errors
- Authentication and authorization
- Idempotency keys
- Retry-safe payment processing
- Per-user rate limiting
- Backward-compatible amount versioning

## Requirements

- Node.js 18+
- npm

## Local Setup

Clone the repository:

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd zpay-endpoint-hardening