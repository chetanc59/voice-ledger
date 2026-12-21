# Voice Ledger API

Base path: `/api`. In the browser, call it on the **web** origin (Next.js proxies `/api/*` to
the API). Locally the API also listens on `http://localhost:4000`.

All bodies are JSON. Request schemas live in `packages/shared/src/schemas` (zod) and response
types in `packages/shared/src/types.ts`.

## Conventions

**Authentication.** `POST /auth/register` and `POST /auth/login` return a short-lived access token
(15 minutes) and set the refresh cookie:

```
Set-Cookie: vl_refresh=<opaque>; Path=/api/auth; HttpOnly; Secure; SameSite=Lax; Expires=<+30 days>
```

Send the access token as `Authorization: Bearer <accessToken>` on every route except
register, login, refresh and health. When it expires (401), call `POST /auth/refresh`. The browser
sends the cookie automatically, and you get a new access token plus a **rotated** cookie.

**Tenant scope.** Every party, entry and summary route works on the **signed-in user's shop**. A
shop id is never accepted from the client. Another shop's ids return `404`, the same as ids that
do not exist. Until the user creates a shop, these routes return `409 SHOP_REQUIRED`.

**Money** is always integer **paise** (₹1 = 100 paise). One entry is at most `100000000`
(₹10,00,000). Balances are signed:

| Party kind | `balancePaise > 0`         | `balancePaise < 0`                |
| ---------- | -------------------------- | --------------------------------- |
| CUSTOMER   | the customer owes the shop | the shop holds a customer advance |
| SUPPLIER   | the shop owes the supplier | the shop paid a supplier advance  |

Effect of each entry: `CREDIT_GIVEN +`, `PAYMENT_RECEIVED −`, `SUPPLIER_PURCHASE +`,
`SUPPLIER_PAYMENT −`. A reversal entry has the opposite sign of the entry it reverses.

**Dates.** `entryDate` is a calendar date `YYYY-MM-DD` (it defaults to today in Asia/Kolkata).
Timestamps (`createdAt`) are ISO 8601 UTC.

**Errors.** Every error has the same shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request is invalid.",
    "details": [{ "path": "body.amountPaise", "message": "Amount must be more than zero" }]
  }
}
```

| Status | Codes                                                                         |
| ------ | ----------------------------------------------------------------------------- |
| 400    | `BAD_REQUEST` (e.g. malformed JSON)                                           |
| 401    | `UNAUTHORIZED`, `INVALID_CREDENTIALS`                                         |
| 404    | `NOT_FOUND`                                                                   |
| 409    | `CONFLICT`, `EMAIL_TAKEN`, `SHOP_EXISTS`, `SHOP_REQUIRED`, `ALREADY_REVERSED` |
| 413    | `PAYLOAD_TOO_LARGE` (body over 100 kB)                                        |
| 422    | `VALIDATION_ERROR` (with `details`), `IDEMPOTENCY_KEY_MISMATCH`               |
| 429    | `RATE_LIMITED`                                                                |
| 500    | `INTERNAL` (no internals or stack traces, ever)                               |
| 501    | `NOT_IMPLEMENTED`                                                             |
| 503    | `SERVICE_UNAVAILABLE` (database down)                                         |

Every response carries an `x-request-id` header. Send your own `x-request-id` (8 to 64
characters: letters, digits, `-`) to correlate logs.

**Rate limits.** Register, login and refresh: 20 requests per 15 minutes per IP. Login also has
10 attempts per 15 minutes per email. Everything else: 600 requests per minute per IP.
`RateLimit` headers (IETF draft 8) are included.

---

## Health

### `GET /health`

Public. Checks the database with `SELECT 1`.

```http
GET /api/health
```

```json
200 { "ok": true, "db": "up" }
```

```json
503 { "error": { "code": "SERVICE_UNAVAILABLE", "message": "Database is unreachable.", "details": { "db": "down" } } }
```

---

## Auth

### `POST /auth/register`

Public, rate limited. Email is trimmed and lowercased. Password: 8 to 128 characters.

```http
POST /api/auth/register
Content-Type: application/json

{ "email": "ramesh@example.com", "password": "correct horse battery" }
```

```json
201
Set-Cookie: vl_refresh=…; Path=/api/auth; HttpOnly; SameSite=Lax; …

{
  "user": { "id": "0b8f…", "email": "ramesh@example.com", "createdAt": "2026-12-21T10:00:00.000Z" },
  "accessToken": "eyJhbGciOiJIUzI1NiIs…",
  "expiresIn": 900
}
```

Errors: `409 EMAIL_TAKEN`, `422 VALIDATION_ERROR`, `429 RATE_LIMITED`.

### `POST /auth/login`

Public, rate limited (per IP and per email). Same response as register, with status `200`.

```http
POST /api/auth/login
Content-Type: application/json

{ "email": "ramesh@example.com", "password": "correct horse battery" }
```

Errors: `401 INVALID_CREDENTIALS`. The response is identical for an unknown email and a wrong
password, and both take the same time.

### `POST /auth/refresh`

Public, rate limited. Reads the `vl_refresh` cookie, revokes it, and issues a new access token
and a new cookie (rotation).

```http
POST /api/auth/refresh
Cookie: vl_refresh=…
```

```json
200 { "user": { … }, "accessToken": "eyJ…", "expiresIn": 900 }
```

Errors: `401 UNAUTHORIZED` when the cookie is missing, unknown or expired. A token that was
**already rotated** is treated as stolen: the request is rejected and **every** session of that
user is revoked.

### `POST /auth/logout`

Requires auth. Revokes the presented refresh token and clears the cookie.

```http
POST /api/auth/logout
Authorization: Bearer eyJ…
Cookie: vl_refresh=…
```

```
204 No Content
Set-Cookie: vl_refresh=; Path=/api/auth; Expires=Thu, 01 Jan 1970 00:00:00 GMT; …
```

### `GET /me`

Requires auth. The signed-in user and their shop (`null` until it is created).

```json
200
{
  "user": { "id": "0b8f…", "email": "ramesh@example.com", "createdAt": "2026-12-21T10:00:00.000Z" },
  "shop": { "id": "5c1d…", "name": "Sharma General Store", "language": "HI", "createdAt": "2026-12-21T10:01:00.000Z" }
}
```

---

## Shop

### `POST /shop`

Requires auth. Creates the user's shop (one shop per user). `language` is `HI` (default) or `EN`.

```http
POST /api/shop
Authorization: Bearer eyJ…
Content-Type: application/json

{ "name": "Sharma General Store", "language": "HI" }
```

```json
201 { "id": "5c1d…", "name": "Sharma General Store", "language": "HI", "createdAt": "2026-12-21T10:01:00.000Z" }
```

Errors: `409 SHOP_EXISTS`.

### `GET /shop`

Requires auth. `200` with the shop as above, or `404 NOT_FOUND` if none exists yet.

---

## Parties

### `GET /parties?search=`

Requires auth and a shop. Without `search`: all parties A to Z (up to 500), each with its balance.
With `search`: the **top 10** matches by trigram similarity (`pg_trgm`) on the name and name
variants, plus case-insensitive substring matches (works for Devanagari too).

```http
GET /api/parties?search=ramsh
Authorization: Bearer eyJ…
```

```json
200
{
  "parties": [
    {
      "id": "9a3e…",
      "name": "Ramesh Kumar",
      "nameVariants": ["Ramesh bhai", "रमेश"],
      "phone": "+919876543210",
      "kind": "CUSTOMER",
      "createdAt": "2026-12-21T10:05:00.000Z",
      "balancePaise": 50000
    }
  ]
}
```

### `POST /parties`

Requires auth and a shop. `kind`: `CUSTOMER` or `SUPPLIER`. `phone` is optional; 10-digit
Indian mobile numbers in any common format are stored as E.164 (`+91…`). `nameVariants`
(at most 10) are deduplicated.

```http
POST /api/parties
Authorization: Bearer eyJ…
Content-Type: application/json

{ "name": "Ramesh Kumar", "kind": "CUSTOMER", "phone": "98765 43210", "nameVariants": ["Ramesh bhai", "रमेश"] }
```

```json
201 { "id": "9a3e…", "name": "Ramesh Kumar", "nameVariants": ["Ramesh bhai", "रमेश"], "phone": "+919876543210", "kind": "CUSTOMER", "createdAt": "…", "balancePaise": 0 }
```

### `GET /parties/:id`

Requires auth and a shop. `200` with one party (as above, with its balance) or `404`.

### `PATCH /parties/:id`

Requires auth and a shop. Updates `name`, `phone` (`null` clears it) and/or `nameVariants`.
`kind` cannot change, because entries depend on it.

```http
PATCH /api/parties/9a3e…
Authorization: Bearer eyJ…
Content-Type: application/json

{ "name": "Ramesh K.", "phone": null }
```

```json
200 { "id": "9a3e…", "name": "Ramesh K.", "phone": null, … }
```

Errors: `404`, `422` (including an unknown key such as `kind`).

### `GET /parties/:id/entries?from=&to=`

Requires auth and a shop. The party's statement, oldest first, with a running balance. With
`from`, the opening balance is the sum of all entries dated before `from`. Both bounds are
inclusive `YYYY-MM-DD` dates.

```http
GET /api/parties/9a3e…/entries?from=2026-12-01&to=2026-12-31
Authorization: Bearer eyJ…
```

```json
200
{
  "party": { "id": "9a3e…", "name": "Ramesh Kumar", "kind": "CUSTOMER", "balancePaise": 30000, … },
  "from": "2026-12-01",
  "to": "2026-12-31",
  "openingBalancePaise": 0,
  "closingBalancePaise": 30000,
  "entries": [
    {
      "id": "e1…", "partyId": "9a3e…", "type": "CREDIT_GIVEN", "amountPaise": 50000,
      "note": "Atta 10kg", "entryDate": "2026-12-20", "source": "TYPED",
      "reversesEntryId": null, "reversedByEntryId": null,
      "effectPaise": 50000, "runningBalancePaise": 50000, "createdAt": "…"
    },
    {
      "id": "e2…", "partyId": "9a3e…", "type": "PAYMENT_RECEIVED", "amountPaise": 20000,
      "note": null, "entryDate": "2026-12-21", "source": "VOICE",
      "reversesEntryId": null, "reversedByEntryId": null,
      "effectPaise": -20000, "runningBalancePaise": 30000, "createdAt": "…"
    }
  ]
}
```

Errors: `404`, `422` (bad date, or `from` after `to`).

---

## Entries

### `POST /entries`

Requires auth, a shop and an **`Idempotency-Key`** header: 8 to 128 characters from
`A-Z a-z 0-9 _ . : -`. A UUID per user action is ideal. Creates one entry in a transaction.

- The first request with a key returns `201` and the new entry.
- A repeat with the same key and the same body (a retry, double tap or concurrent duplicate)
  returns **`200` with the original entry**. No second row is created.
- The same key with a **different** body returns `422 IDEMPOTENCY_KEY_MISMATCH`.

The entry `type` must fit the party kind: customers take `CREDIT_GIVEN` / `PAYMENT_RECEIVED`;
suppliers take `SUPPLIER_PURCHASE` / `SUPPLIER_PAYMENT`. `source` is `TYPED` (default), `VOICE`
or `WHATSAPP`.

```http
POST /api/entries
Authorization: Bearer eyJ…
Idempotency-Key: 6f1b2c3d-1a2b-4c3d-9e8f-0a1b2c3d4e5f
Content-Type: application/json

{ "partyId": "9a3e…", "type": "CREDIT_GIVEN", "amountPaise": 50000, "note": "Atta 10kg", "entryDate": "2026-12-20" }
```

```json
201
{
  "id": "e1…", "partyId": "9a3e…", "type": "CREDIT_GIVEN", "amountPaise": 50000,
  "note": "Atta 10kg", "entryDate": "2026-12-20", "source": "TYPED",
  "reversesEntryId": null, "reversedByEntryId": null, "effectPaise": 50000,
  "createdAt": "2026-12-21T10:10:00.000Z"
}
```

Errors: `404` (party not in your shop), `422` (missing or invalid key, amount not a positive
integer, amount over ₹10,00,000, type does not fit the party kind, unknown keys),
`422 IDEMPOTENCY_KEY_MISMATCH`.

### `POST /entries/:id/reverse`

Requires auth and a shop. Ledger entries are never edited or deleted. To undo one, append a
**reversal**: the same party, type and amount, with the opposite effect, dated today.

```http
POST /api/entries/e1…/reverse
Authorization: Bearer eyJ…
```

```json
201
{
  "id": "e3…", "partyId": "9a3e…", "type": "CREDIT_GIVEN", "amountPaise": 50000,
  "note": null, "entryDate": "2026-12-21", "source": "TYPED",
  "reversesEntryId": "e1…", "reversedByEntryId": null, "effectPaise": -50000, "createdAt": "…"
}
```

Errors: `404`, `409 ALREADY_REVERSED` (also when two reversals race), `409 CONFLICT` (the entry
is itself a reversal).

---

## Summary

### `GET /summary`

Requires auth and a shop. Totals computed in SQL from the ledger, plus the 5 parties with the
largest absolute balance.

- `totalReceivablePaise` = customer balances > 0, plus supplier advances (supplier balances < 0)
- `totalPayablePaise` = supplier balances > 0, plus customer advances (customer balances < 0)

```json
200
{
  "totalReceivablePaise": 50000,
  "totalPayablePaise": 150000,
  "topParties": [
    { "id": "…", "name": "Wholesaler", "kind": "SUPPLIER", "balancePaise": 150000, … },
    { "id": "…", "name": "Ramesh Kumar", "kind": "CUSTOMER", "balancePaise": 50000, … }
  ]
}
```

---

## Voice

### `POST /voice`

Requires auth and a shop. Not built yet.

```json
501 { "error": { "code": "NOT_IMPLEMENTED", "message": "Voice entries are not available yet." } }
```
