# Giga Exchange (Server Only)

Giga Exchange is a backend-only digital-wallet API built with FastAPI and SQLite. There is no frontend, web UI, or static file serving — this repository exposes the HTTP API and nothing else.

## Data model

Each user is identified by their phone number. **The user id is the phone number** (for example `+15550000001`); usernames do not exist.

A user stores only:

- `id` — the normalized phone number
- `password_hash` — Argon2id password hash
- `balance_cents` — wallet balance, in minor units
- transaction history, stored in the `transactions` table

Amounts are stored only as integer minor units (`balance_cents`, `amount_cents`), plus a plain decimal `amount` string in responses. There is no currency name in the API — clients decide how to display the amount (for example, as Taka).

## Features

- Account registration and login with phone number + password
- Password hashing with Argon2id
- Bearer-token session authentication
- Wallet balance and transaction history
- P2P transfers with input validation, idempotency keys, and atomic database updates
- QR-based payment flows with signed payloads (the QR encodes the phone-number user id)
- Demo-funding endpoint gated by an environment-controlled admin token
- Login rate limiting, audit logging, and security response headers

## Quick start

1. Create a virtual environment and install dependencies:
   ```bash
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```
2. Copy the environment file:
   ```bash
   cp .env.example .env
   ```
3. Initialize the database and demo seed:
   ```bash
   python -m server.app --init-db
   ```
4. Start the API server:
   ```bash
   uvicorn server.app:app --reload --host 0.0.0.0 --port 8000
   ```

Interactive API docs are served at http://localhost:8000/docs. The existing SQLite database is migrated automatically from the old integer-id + username schema to the phone-number-id schema on startup, preserving users, balances, and transactions.

## Demo accounts

The database bootstrap creates demo accounts when the database is empty. Both use the password `Password123!`:

- `+15550000001` (balance: 1000.00)
- `+15550000002` (balance: 2500.00)

## API overview

All authenticated routes expect `Authorization: Bearer <token>`.

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | Service health check |
| POST | `/api/auth/register` | Register with `phone_number`, `password`, `confirm_password` |
| POST | `/api/auth/login` | Log in with `phone_number` and `password`; returns a bearer token |
| POST | `/api/auth/logout` | Invalidate the current session |
| POST | `/api/auth/change-password` | Change the password (`current_password`, `new_password`) |
| GET | `/api/users/me` | Current user profile and wallet |
| GET | `/api/users/{user_id}` | Own account only; `user_id` is the phone number |
| GET | `/api/wallet` | Wallet balance |
| GET | `/api/transactions` | Transaction history |
| POST | `/api/transactions/transfer` | Send funds by `recipient` phone number |
| GET | `/api/qr/me` | Signed payment QR payload and PNG data URL |
| POST | `/api/qr/resolve` | Resolve a QR payload to the user id |
| POST | `/api/admin/demo-fund` | Credit a wallet (requires `X-Admin-Token` and a non-production env) |

### Example requests

Register:

```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"phone_number":"+15550001234","password":"Password123!","confirm_password":"Password123!"}'
```

Login:

```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"phone_number":"+15550001234","password":"Password123!"}'
```

Transfer by phone number:

```bash
curl -X POST http://localhost:8000/api/transactions/transfer \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <token>' \
  -d '{"recipient":"+15550000001","amount":"10.00","description":"Lunch"}'
```

## Admin funding

The demo-funding route is gated and disabled in production mode (`GIGA_ENV=production`). Send the configured `GIGA_ADMIN_TOKEN` in the `X-Admin-Token` header and target a user by phone number:

```bash
curl -X POST http://localhost:8000/api/admin/demo-fund \
  -H 'Content-Type: application/json' \
  -H 'X-Admin-Token: change-me-admin-token' \
  -d '{"user_id":"+15550000001","amount":"25.00"}'
```

## Environment variables

See `.env.example` for defaults:

- `GIGA_DB_PATH` — SQLite database file location
- `GIGA_ENV` — `development` or `production`
- `GIGA_ADMIN_TOKEN` — token for the demo-funding route
- `GIGA_QR_SECRET` — HMAC secret for QR payloads
- `GIGA_CORS_ORIGINS` — comma-separated allowed origins for API clients
- `GIGA_SESSION_TTL_DAYS` — session lifetime in days

## Testing

```bash
pytest -q
```
