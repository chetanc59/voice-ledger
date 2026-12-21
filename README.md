<<<<<<< HEAD
# voice-ledger
=======
# Voice Ledger

A voice-first shop ledger (khata) for Indian shopkeepers. The owner says one sentence in Hindi,
Hinglish or English ("Ramesh ko 500 ka maal udhaar diya"), checks a confirmation card and taps
confirm. The entry is then saved in an append-only ledger.

This repository is a full-stack portfolio project: a Next.js PWA, a hand-written Express +
Postgres API (own auth, own SQL decisions, own tests) and a shared TypeScript package. The voice
pipeline (speech-to-text, LLM parsing, WhatsApp) is **not built yet**; the API has stub adapters
and a `501` route for it.

| Package            | What it is                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------------- |
| `web/`             | Next.js 16 App Router PWA, SCSS design system, next-intl (en/hi). See [web/README.md](web/README.md) |
| `api/`             | Express 5 + Prisma 7 + Postgres. Auth, shops, parties, ledger, balances                              |
| `packages/shared/` | `@voice-ledger/shared`: zod schemas, response types, error codes, money helpers                      |

Docs: [docs/api.md](docs/api.md) (every endpoint) · [docs/deploy.md](docs/deploy.md) (Vercel + Neon)

## Run it locally

Requirements: **Node 26** (current LTS; `.nvmrc`), **pnpm 12**, and **Docker** for Postgres.

```bash
corepack enable                 # or: npm i -g pnpm@12
pnpm install                    # builds packages/shared, generates the Prisma client, installs git hooks
docker compose up -d            # Postgres 18: databases voice_ledger and voice_ledger_test
cp api/.env.example api/.env    # then set JWT_ACCESS_SECRET to 32+ random characters
cp web/.env.example web/.env.local
pnpm --filter api db:deploy     # apply migrations to the dev database
pnpm dev                        # web on http://localhost:3000, api on http://localhost:4000
```

Open http://localhost:3000 → **Create an account** (shop name, email, password) → Home shows
the balances. Parties and entries have no UI yet; create them through the API (examples in
[docs/api.md](docs/api.md) and the smoke test in [docs/deploy.md](docs/deploy.md#5-smoke-test)),
then reload Home.

`package.json` pins Node 26 through `devEngines.runtime` with `onFail: download`, so pnpm fetches
Node 26 for this repo's scripts even if your global Node is older.

## Scripts (root)

| Script                   | What it does                                                    |
| ------------------------ | --------------------------------------------------------------- |
| `pnpm dev`               | Builds `shared`, then runs shared (watch), web and api together |
| `pnpm build`             | Builds every package (shared → api `tsc` → web `next build`)    |
| `pnpm lint`              | ESLint everywhere, plus Stylelint for web                       |
| `pnpm typecheck`         | `tsc --noEmit` everywhere                                       |
| `pnpm test`              | Every package's tests. The api db tests need Postgres running   |
| `pnpm format`            | Prettier                                                        |
| `pnpm db:up` / `db:down` | `docker compose up -d` / `down`                                 |

Per package: `pnpm --filter api <script>`. Useful api scripts: `test:unit` (no database),
`test:db`, `db:migrate` (create a migration in development), `db:deploy`, `prisma …`,
`admin:purge-shop`.

The pre-commit hook runs ESLint, Stylelint and Prettier on staged files. CI
(`.github/workflows/ci.yml`) runs install, lint, typecheck, test and build, with a Postgres 18
service container.

## Environment variables

**api** (`api/.env`, see [api/.env.example](api/.env.example)):

| Variable                                                                                         | Purpose                                                                                       |
| ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                                                   | Postgres URL used by the app. On Neon: the **pooled** string                                  |
| `DIRECT_URL`                                                                                     | Postgres URL used only by `prisma migrate` (prisma.config.ts). On Neon: the **direct** string |
| `TEST_DATABASE_URL`                                                                              | Test database. Its name must end in `_test` (tests truncate every table)                      |
| `JWT_ACCESS_SECRET`                                                                              | HS256 key for access tokens, 32+ characters                                                   |
| `ACCESS_TOKEN_TTL_SECONDS`, `REFRESH_TOKEN_TTL_DAYS`                                             | Defaults: 900 (15 min), 30                                                                    |
| `COOKIE_SECURE`                                                                                  | Defaults to `true` in production                                                              |
| `CORS_ORIGINS`                                                                                   | Comma-separated allowlist. Default empty (the web app proxies `/api`)                         |
| `TRUST_PROXY`                                                                                    | Express `trust proxy`. Default `1` in production (Vercel), `loopback` otherwise               |
| `RATE_LIMIT_*`                                                                                   | Window and limits for auth, login-per-email and general routes                                |
| `DB_POOL_MAX`, `PORT`, `LOG_LEVEL`, `NODE_ENV`                                                   | Runtime settings                                                                              |
| `PARSE_MODEL` (default `claude-haiku-5-5`), `SARVAM_API_KEY`, `ANTHROPIC_API_KEY`, `DAILY_*_CAP` | Future voice pipeline (unused)                                                                |

All of these are validated with zod at startup (`api/src/config/env.ts`). A bad or missing value
stops the process with one message that lists every problem.

**web** (`web/.env.local`): `API_URL`, the API origin that `/api/*` is proxied to (default
`http://localhost:4000`).

## Folder structure

```
.github/workflows/   ci.yml (lint, typecheck, test with Postgres, build), migrate.yml (manual)
docker-compose.yml   local Postgres 18 (+ docker/postgres/init.sql creates the test database)
docs/                api.md, deploy.md
packages/shared/     src/{schemas,errors,money,types}.ts  -> built to dist/ on install
web/                 Next.js app (see web/README.md)
api/
├─ prisma/
│  ├─ schema.prisma
│  └─ migrations/    20261221120000_init, 20261221120100_ledger_rules (raw SQL rules)
├─ prisma.config.ts  Prisma 7 CLI config (DIRECT_URL)
├─ scripts/          purge-shop.ts (admin path)
├─ src/
│  ├─ index.ts       Vercel entry: export default app
│  ├─ server.ts      local long-running server (listen)
│  ├─ app.ts         builds the Express app (no listen); used by index, server and tests
│  ├─ config/env.ts  zod-validated env
│  ├─ db/prisma.ts   one PrismaClient per process (pg driver adapter, pooled URL)
│  ├─ middleware/    request-id (+ logging), auth (requireAuth, requireShop), validate, error-handler, rate-limit
│  ├─ routes/        auth, me, shop, party, entry, summary, voice (501), health
│  ├─ controllers/   parse request → call service → shape response
│  ├─ services/      business rules and transactions
│  ├─ repositories/  ALL database access; tenant methods take shopId first
│  ├─ adapters/      stt/ (Transcriber + Sarvam stub), llm/ (EntryParser + Anthropic stub)
│  ├─ lib/           AppError, hash (argon2id), tokens (JWT), logger (pino)
│  └─ types/         Express request augmentation
└─ test/
   ├─ global-setup.ts   applies every migration to the test DB (prisma migrate reset)
   ├─ setup.ts          points the app at the test DB; truncates every table before each test
   ├─ helpers.ts        createUserAndShop(), loginAgent(), createParty(), createEntry(), …
   ├─ *.test.ts         integration tests (supertest + real Postgres)
   └─ unit/             no-database tests (architecture rules, tokens, env, HTTP edge cases)
```

## Architecture decisions

### Why integer paise

Money is stored, validated and returned as **integer paise** (`amount_paise INTEGER`), never as
a float or a rupee decimal. `0.1 + 0.2 !== 0.3` in JavaScript, and rounding errors in a ledger
become disputes with customers. Integers add up exactly in JS and in Postgres. Balances are
summed as `bigint` and converted to a JS number only after `Number.isSafeInteger` checks it.
Formatting to `₹1,25,000.50` (Indian grouping) and parsing user input happen at the edges, with
string and integer maths in `packages/shared/src/money.ts`. The per-entry cap (₹10,00,000) is
checked twice: by zod and by a database `CHECK` constraint.

### Why append-only with reversals

A khata is a record of what happened. Editing or deleting history destroys the audit trail and
makes "who changed my balance?" unanswerable. So `ledger_entries` is **append-only, enforced by
the database**: a trigger rejects every `UPDATE`, `DELETE` and `TRUNCATE` from any client, not
only from the API. A mistake is corrected by **appending a reversal**: an entry with the same
shop, party, type and amount, whose effect counts negatively. Another trigger checks that a
reversal matches its original, a `UNIQUE` index on `reverses_entry_id` allows only one reversal
per entry, and the API returns `409` for a second attempt (also when two requests race).

**Deleting a shop** (the only way rows ever leave the ledger) is an explicit admin path, not an
HTTP route:

```bash
pnpm --filter api admin:purge-shop <shopId> --yes
```

It deletes the shop in one transaction that first sets the transaction-local flag
`voice_ledger.allow_shop_purge = on`. The append-only trigger permits deletes only when that
flag is set **and** the delete is a cascade from `shops` (`pg_trigger_depth() > 1`). A direct
`DELETE FROM ledger_entries` still fails even with the flag. Nothing is disabled, and the flag
ends with the transaction. Tests cover the purge, the cascade without the flag, and the
flag-only direct delete.

### How idempotency works

Phones on flaky networks retry. `POST /entries` therefore requires an `Idempotency-Key` header
(the client makes one UUID per user action and reuses it on retries). The database has
`UNIQUE (shop_id, idempotency_key)`, and the insert is
`INSERT … ON CONFLICT (shop_id, idempotency_key) DO NOTHING RETURNING id`:

- The first request inserts the row and returns `201`.
- A sequential retry finds the existing row and returns `200` with the original entry.
- **Concurrent** duplicates: Postgres makes the second insert wait for the first transaction,
  then insert nothing. That request then reads the committed row and returns `200`. Exactly
  one row exists, and the test fires 5 parallel requests to prove it.
- The same key with a different body is a client bug and returns `422 IDEMPOTENCY_KEY_MISMATCH`
  instead of silently returning a different entry.

Keys are scoped per shop, so two shops can never collide.

### How tenant isolation is enforced and tested

Every shop's data lives in shared tables (`parties`, `ledger_entries`, `voice_events`), so
isolation must hold on every query:

1. **The client never chooses the shop.** `requireAuth` verifies the JWT. `requireShop` resolves
   _the user's own_ shop id and puts it on `req.shop`. Request schemas are strict, so a `shopId`
   in a body is a `422`.
2. **Only repositories touch the database**, and every tenant repository method takes `shopId`
   as its first parameter and filters by it (`WHERE shop_id = $1` / `where: { id, shopId }`). A
   foreign id simply matches nothing and becomes `404`, indistinguishable from "does not exist".
3. **The database backs it up.** `ledger_entries(party_id, shop_id)` is a composite foreign key
   to `parties(id, shop_id)`, so an entry can never point at another shop's party, even through
   raw SQL. The reversal trigger also requires the same shop.
4. **It is checked mechanically.** ESLint forbids importing the Prisma client outside
   `src/repositories`. `test/unit/architecture.test.ts` reads the source and fails if Prisma or
   raw SQL appears elsewhere, if a tenant repository method does not take `shopId` first, or if
   a tenant query lacks a `shop_id` filter.
5. **It is tested end to end.** `test/tenant-isolation.test.ts` creates two shops and calls every
   party and entry route with shop A's token on shop B's ids (get, patch, statement, create
   entry, reverse, list, search, summary). It asserts a `404`, that nothing leaks in the body,
   and that shop B's data is unchanged.

### Why balances are computed, not stored

A stored balance is a second copy of the truth that can drift from the entries (a missed update,
a race, a manual fix). Here the balance is **always** `SUM(ledger_entry_effect(type, amount_paise,
reverses_entry_id))`, computed in SQL. The effect function lives in one place, the migration:
`+` for credit given and supplier purchases, `−` for payments, negated for reversals. Party
lists, statements (with a window-function running balance and an opening balance) and the
summary all use it. The `(shop_id, party_id, entry_date)` index keeps these fast at shop scale.
If a shop ever grows large enough to need it, a cached balance could be added later as a derived
value and checked against the sum. `test/balances.test.ts` generates random entries and
reversals (seeded) and compares every API balance, running balance and summary total with an
independent computation.

### Auth

Email and password. Passwords are hashed with **argon2id**. Login runs a dummy verification for
unknown emails, so timing does not reveal which emails exist. Access tokens are **15-minute
HS256 JWTs** sent as `Authorization: Bearer` and kept in memory by the web app, never in
`localStorage`.

Refresh tokens are 256-bit random strings in an **httpOnly, SameSite=Lax cookie** scoped to
`Path=/api/auth` (`Secure` in production). Only their SHA-256 is stored. Every refresh
**rotates** the token in one atomic `UPDATE … RETURNING`, so concurrent refreshes cannot both
win. Presenting an already-rotated token is treated as theft and revokes all of the user's
sessions. Logout revokes the presented token. Auth routes are rate limited per IP, and login also
per email.

### Logging and errors

pino writes JSON logs, one line per request: request id, method, path without the query string,
status and duration. Bodies, headers, cookies, passwords and tokens are never logged, and
redaction paths are a second safety net. Every error response has the shape
`{ error: { code, message, details? } }`. Unexpected errors are logged with their stack
server-side and returned as a generic `500`.

### Serverless constraints

The API runs as one Vercel function and locally as a normal server (`server.ts`). It keeps no
state between requests that matters and writes nothing to disk. There is one PrismaClient per
process, reused across warm invocations. **Rate limiting uses the in-memory store**, which is
per instance: on Vercel, with many instances, the effective limit is higher than configured. Use
a shared store (Redis / Upstash) for `express-rate-limit` if the API scales to multiple
instances.

## Testing

```bash
docker compose up -d
pnpm test                         # everything (api db tests apply migrations to voice_ledger_test first)
pnpm --filter api test:unit       # api tests that need no database
```

The api integration tests use **supertest against a real Postgres** (no database mocks). Every
migration is applied before the run, and every table is truncated before each test. Covered:
auth (register, login, wrong password, refresh rotation, reuse detection, logout), tenant
isolation, idempotency (sequential and concurrent), the append-only ledger (raw-SQL update,
delete and truncate fail; reversal rules; shop purge), randomised balances, money limits,
validation details, search, summary and the `501` voice route.
>>>>>>> 3942fbe33a88d7af288f270a813a7d3912c8ff42
