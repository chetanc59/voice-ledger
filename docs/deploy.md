# Deploying Voice Ledger (Vercel + Neon)

This is a portfolio deployment on free tiers, not a production setup. The pieces:

| Piece      | Where                | Notes                                                          |
| ---------- | -------------------- | -------------------------------------------------------------- |
| Database   | Neon (free Postgres) | Two connection strings: pooled (app) and direct (migrations)   |
| API        | Vercel project #1    | Root directory `api/`, Express preset, one serverless function |
| Web        | Vercel project #2    | Root directory `web/`, Next.js preset                          |
| Migrations | GitHub Actions       | Manual `Migrate database` workflow, never during a build       |

The browser only talks to the **web** origin. `web/next.config.ts` rewrites `/api/:path*` to the
API project, so the refresh cookie is first-party and the API needs no CORS.

You need accounts on Neon, Vercel and GitHub, with this repository pushed to GitHub. Never paste
secrets into chat, issues or commits: use the dashboards and repository secrets only.

---

## 1. Create the Neon database

1. In the Neon console, create a project. Pick the region closest to your users (for India, the
   Singapore region is usually the nearest).
2. Open **Connect** (Connection details) for the default branch and database:
   - Turn **Connection pooling ON** and copy the string. This is the **pooled** URL; its host
     contains `-pooler`. You will use it as `DATABASE_URL`.
   - Turn **Connection pooling OFF** and copy the string again. This is the **direct** URL. You
     will use it as `DIRECT_URL`.
3. Make sure both strings end with `?sslmode=require` (Neon adds it, sometimes with
   `&channel_binding=require`; keep both parameters).

Why two URLs: the app runs as many short-lived serverless instances, so it connects through
Neon's pooler (PgBouncer). `prisma migrate` needs a direct session-level connection (advisory
locks, DDL), so migrations use the direct URL.

## 2. Run the migrations (GitHub Actions)

1. GitHub → the repository → **Settings → Secrets and variables → Actions → New repository
   secret**: name `DIRECT_URL`, value = the **direct** Neon URL.
2. **Actions → Migrate database → Run workflow** (branch `main`, or the branch you deploy).
3. The log should end with `All migrations have been successfully applied.` It creates the
   tables, the `pg_trgm` extension, the CHECK constraints and the append-only and reversal
   triggers.

Run this workflow again whenever a new folder appears in `api/prisma/migrations/`, **before**
deploying code that needs it. Vercel builds never run migrations.

## 3. Create the API project on Vercel

1. Vercel → **Add New → Project** → import the repository.
2. **Root Directory**: `api`. Vercel detects the **Express** preset; leave the build command,
   output directory and install command empty (defaults).
3. Keep **"Include files outside the root directory in the Build Step"** enabled (the default). The
   API imports the workspace package `packages/shared`.
4. **Node.js version** (Settings → General): choose the newest version Vercel offers that is 24.x
   or later (`engines.node` is `>=24.15.0`).
5. **Environment variables** (Production, and Preview if you use preview deployments):

   | Variable                                                                                              | Value                                                                                         | Required |
   | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------- |
   | `DATABASE_URL`                                                                                        | Neon **pooled** URL (host contains `-pooler`, `sslmode=require`)                              | yes      |
   | `JWT_ACCESS_SECRET`                                                                                   | 32+ random characters (`node -e "console.log(crypto.randomBytes(48).toString('base64url'))"`) | yes      |
   | `DB_POOL_MAX`                                                                                         | `5` (default). Connections per function instance.                                             | no       |
   | `ACCESS_TOKEN_TTL_SECONDS`                                                                            | `900` (default, 15 minutes)                                                                   | no       |
   | `REFRESH_TOKEN_TTL_DAYS`                                                                              | `30` (default)                                                                                | no       |
   | `CORS_ORIGINS`                                                                                        | leave **empty** (the web project proxies `/api`)                                              | no       |
   | `TRUST_PROXY`                                                                                         | leave empty (defaults to `1` hop in production)                                               | no       |
   | `LOG_LEVEL`                                                                                           | `info` (default)                                                                              | no       |
   | `RATE_LIMIT_AUTH_MAX`, `RATE_LIMIT_LOGIN_PER_EMAIL_MAX`, `RATE_LIMIT_API_MAX`, `RATE_LIMIT_WINDOW_MS` | defaults are fine                                                                             | no       |
   | `PARSE_MODEL`                                                                                         | `claude-haiku-5-5` (default; voice pipeline not built yet)                                    | no       |
   | `SARVAM_API_KEY`, `ANTHROPIC_API_KEY`, `DAILY_STT_MINUTES_CAP`, `DAILY_LLM_CALLS_CAP`                 | not used yet                                                                                  | no       |

   Do **not** set `DIRECT_URL` here: the running API never migrates. `NODE_ENV=production` is
   set by Vercel, which also makes the refresh cookie `Secure`.

6. Deploy. During install, `api`'s `postinstall` runs `prisma generate`, and
   `packages/shared`'s `prepare` builds it. Vercel serves the default export of
   `api/src/index.ts` (see the [Vercel Express guide](https://vercel.com/docs/frameworks/backend/express)).
   No `vercel.json` is needed.
7. Note the deployment URL, e.g. `https://voice-ledger-api.vercel.app`, and check it:
   `https://<api-url>/api/health` should return `{"ok":true,"db":"up"}`.

## 4. Create the web project on Vercel

1. **Add New → Project** → import the **same** repository again.
2. **Root Directory**: `web`. Framework preset: **Next.js**. Keep "Include files outside the root
   directory" enabled.
3. **Node.js version**: same as the API project.
4. **Environment variables**:

   | Variable  | Value                                                                                           | Required |
   | --------- | ----------------------------------------------------------------------------------------------- | -------- |
   | `API_URL` | The API project URL from step 3, e.g. `https://voice-ledger-api.vercel.app` (no trailing slash) | yes      |

   `API_URL` is read at **build time** by the `/api` rewrite in `next.config.ts`. After changing
   it, redeploy the web project. The build fails on purpose if it is missing.

5. Deploy and open the web URL.

## 5. Smoke test

In the browser: open the web URL → **Create an account** (shop name, email, password) → you land
on Home with ₹0 balances → Settings shows "Signed in as …" → Sign out → Sign in again.

Parties and entries have no UI yet, so test them through the API **via the web origin** (that is
how the browser reaches it). With `curl` (replace `WEB`):

```bash
WEB=https://your-web.vercel.app
JAR=$(mktemp)

# Register (sets the refresh cookie) and keep the access token
TOKEN=$(curl -s -c "$JAR" -H 'content-type: application/json' \
  -d '{"email":"smoke@example.com","password":"correct horse battery"}' \
  "$WEB/api/auth/register" | node -pe 'JSON.parse(require("fs").readFileSync(0)).accessToken')

# Log in again (proves login works); refresh rotates the cookie
TOKEN=$(curl -s -c "$JAR" -H 'content-type: application/json' \
  -d '{"email":"smoke@example.com","password":"correct horse battery"}' \
  "$WEB/api/auth/login" | node -pe 'JSON.parse(require("fs").readFileSync(0)).accessToken')
curl -s -b "$JAR" -c "$JAR" -X POST "$WEB/api/auth/refresh"

AUTH="Authorization: Bearer $TOKEN"
curl -s -H "$AUTH" -H 'content-type: application/json' -d '{"name":"Smoke Test Store"}' "$WEB/api/shop"

PARTY=$(curl -s -H "$AUTH" -H 'content-type: application/json' \
  -d '{"name":"Ramesh","kind":"CUSTOMER"}' "$WEB/api/parties" \
  | node -pe 'JSON.parse(require("fs").readFileSync(0)).id')

KEY=$(node -e 'console.log(crypto.randomUUID())')
curl -s -H "$AUTH" -H "Idempotency-Key: $KEY" -H 'content-type: application/json' \
  -d "{\"partyId\":\"$PARTY\",\"type\":\"CREDIT_GIVEN\",\"amountPaise\":50000}" "$WEB/api/entries"
# Same key again: 200 with the same entry, no second row
curl -s -o /dev/null -w '%{http_code}\n' -H "$AUTH" -H "Idempotency-Key: $KEY" -H 'content-type: application/json' \
  -d "{\"partyId\":\"$PARTY\",\"type\":\"CREDIT_GIVEN\",\"amountPaise\":50000}" "$WEB/api/entries"

curl -s -H "$AUTH" "$WEB/api/summary"   # totalReceivablePaise: 50000
curl -s "$WEB/api/health"               # {"ok":true,"db":"up"}
```

Then refresh Home in the browser (signed in as `smoke@example.com`) to see ₹500 under "You will get".

To remove the test shop afterwards, use the admin path (README → "Deleting a shop") with the
direct URL in `api/.env`.

## 6. Troubleshooting

**`/api/health` returns 503 `SERVICE_UNAVAILABLE` / Prisma cannot connect**

- `DATABASE_URL` in the API project must be the **pooled** string (`-pooler` in the host).
  The direct string works too, but you will run out of connections under load.
- The string must include `sslmode=require`. Neon refuses non-TLS connections.
- Copy the string again from Neon if the password was reset; quote nothing, add no spaces.
- A Neon free-tier compute **suspends when idle**; the first request after a pause can take a
  few seconds. The health check waits 3 s before reporting `down`, so retry once.
- Check the API project's **Logs** in Vercel: each request logs one JSON line with its `reqId`
  (also returned in the `x-request-id` header).

**The migrate workflow fails**

- `DIRECT_URL` must be the **direct** (non-pooled) string. Migrations through the pooler can fail
  with prepared-statement or advisory-lock errors.
- `P1001 Can't reach database server`: wrong host, missing `sslmode=require`, or the secret
  is not named exactly `DIRECT_URL`.
- `permission denied to create extension "pg_trgm"`: use the database owner role Neon created
  for the project (the default in the connection string).

**Login works but you are signed out on every page load**

- The web project's `API_URL` must point at the API project, and the web project must have been
  redeployed after setting it.
- Open DevTools → Application → Cookies: `vl_refresh` should exist on the **web** domain with
  path `/api/auth`, `HttpOnly`, `Secure`, `SameSite=Lax`. If it is missing, the browser is calling
  the API domain directly instead of the web origin.

**Rate limiting and client IPs**

- The API sets `trust proxy` to one hop in production, so `req.ip` is the address Vercel puts in
  `X-Forwarded-For`. Because the browser reaches the API through the web project's rewrite,
  check after deploying that this is the visitor's IP and not a Vercel egress address.
- The limiter uses in-memory counters, which are per function instance. That is acceptable for a
  portfolio deployment. For real traffic, use a shared store (Redis / Upstash) with
  `express-rate-limit`'s store option.

---

## TODO: function duration vs. the future `/voice` route

> **TODO (before building the voice pipeline).** `POST /api/voice` will upload audio, call
> speech-to-text (Sarvam) and then the LLM parser (Anthropic) in one request. Check that this fits
> Vercel's function limits on the Hobby plan: **maximum duration** and **request body size**
> (audio uploads).
>
> - Limits page: https://vercel.com/docs/functions/limitations
> - When last checked (2026-12-21), that page listed a 300 s maximum duration on Hobby and a
>   4.5 MB default request body limit. Re-check before relying on either number.
> - Options if it does not fit: compress and cap recordings on the client; upload audio directly
>   to object storage and send only a URL; stream the response; or move the long-running step to
>   a queue or background worker.
