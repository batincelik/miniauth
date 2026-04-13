# MiniAuth

A **production-oriented authentication and identity platform** in a **pnpm monorepo**: multi-application clients, session-first design, hashed refresh tokens with rotation, audit and security events, admin console, BullMQ email delivery, and a Next.js operational UI.

This repository is structured like an internal IAM product you can run, extend, and point to in interviews — not a single-route JWT demo.

## Why it matters

Identity is the security backbone of every product surface. MiniAuth separates **identity core**, **token lifecycle**, **application tenancy**, and **observability** so you can evolve toward OAuth2/OIDC, organizations, and machine credentials without rewriting everything.

## Features

- **Identity**: users, profiles, account states (`ACTIVE`, `PENDING_VERIFICATION`, `LOCKED`, `DISABLED`), email verification, password policy (Argon2).
- **Sessions**: first-class `Session` rows with IP / user-agent, last activity, revocation; refresh token **family** and **rotation** with `replacedBy` lineage.
- **Tokens**: short-lived **JWT access** tokens (HS256 via `jose`); long-lived **opaque refresh** tokens stored as **SHA-256 hashes** only.
- **Applications**: client id, optional confidential secret (hashed), redirect URIs (login/logout kinds), allowed origins, metadata.
- **RBAC**: roles (`user`, `admin`), permissions table, guards for admin APIs.
- **Audit & security**: structured audit log; login attempts with failure reasons; queryable admin views.
- **API keys (scaffold)**: hashed keys, scopes JSON, revoke.
- **OAuth readiness**: OIDC-style metadata route; `OAuthAuthorizationCode` / `OAuthConsent` models for future AS.
- **Email abstraction**: provider interface, dev logger provider, BullMQ worker for outbound mail.
- **API**: Fastify, `/api/v1` REST, Zod validation, unified errors (`code`, `message`, `details`, `requestId`), rate limits, helmet, CORS.
- **Ops**: health / live / ready, graceful shutdown, structured logging with redaction, GitHub Actions CI.

## Architecture (ASCII)

```
┌─────────────┐     HTTPS      ┌──────────────┐
│  Next.js    │ ──────────────►│  Fastify API │
│  apps/web   │   Bearer/JWT   │  apps/api    │
└─────────────┘                └──────┬───────┘
                                     │
                    ┌────────────────┼────────────────┐
                    ▼                ▼                ▼
              ┌──────────┐    ┌──────────┐    ┌────────────┐
              │ Postgres │    │  Redis   │    │  BullMQ    │
              │ Prisma   │    │ rate/queue│   │  worker    │
              └──────────┘    └──────────┘    └────────────┘
```

## Monorepo layout

| Path | Role |
|------|------|
| `apps/api` | Fastify HTTP API (`/api/v1`) |
| `apps/worker` | BullMQ consumers (email jobs) |
| `apps/web` | Next.js App Router console |
| `packages/db` | Prisma schema & migrations |
| `packages/auth` | Auth services, throttling, verification, password flows |
| `packages/crypto` | Argon2, JWT, opaque token hashing |
| `packages/email` | Email provider abstraction |
| `packages/rbac` | Role/permission helpers |
| `packages/shared` | Errors, pagination helpers |
| `packages/logger` | Pino wrapper with redaction |
| `packages/types` | Shared API/token types |
| `packages/config` | Base `tsconfig` |

## Security model (intentional choices)

| Topic | Decision |
|-------|----------|
| Passwords | Argon2id via `@node-rs/argon2` (tunable cost). |
| Refresh tokens | Random opaque tokens; **only SHA-256** stored; rotation revokes previous DB row and links `replacedById`. |
| Access tokens | JWT HS256; validate `sid` + session not revoked on each request. |
| Enumeration | Password reset and similar endpoints return **generic** success messages. |
| Cookies vs Bearer | API uses **Authorization: Bearer** for simplicity; cookies + CSRF are discussed below. |
| Secrets | **Never** committed; `JWT_SECRET` must be long random bytes in production. |

### Cookies vs Bearer (tradeoff)

Bearer tokens in `localStorage` are vulnerable to XSS. A **harder** production profile uses **HttpOnly** cookies for refresh (and sometimes access) with **CSRF** protection for mutating routes. This codebase uses Bearer for clarity and cross-origin SPA friendliness; migrating to cookies is a deployment concern, not a schema change.

### Key rotation

Rotate `JWT_SECRET` by accepting multiple verification keys (kid header) or short overlap windows — scaffold in crypto package via `jose` key sets when you need zero-downtime rotation.

## Flows (sequence summaries)

### Registration

1. `POST /api/v1/auth/register` → Argon2 hash, user `PENDING_VERIFICATION`, hashed verification token row, audit `USER_REGISTERED`.
2. Worker sends email with `/verify-email?token=…`.

### Login and session

1. `POST /api/v1/auth/login` → password verify, account state check, throttle reset, new `Session` + `RefreshToken` (hash), JWT access, login attempt + audit success.

### Refresh rotation

1. Client sends refresh token (opaque).
2. Server hashes, loads row + session + user; validates state and expiry.
3. Transaction: create new refresh row, mark old revoked with `replacedById`, bump session activity, return new refresh + access JWT.

### Password reset

1. `POST …/password/forgot` → invalidate prior reset tokens for user, new hashed token, email job (generic response always).

### Revoke session

1. `DELETE /api/v1/sessions/:id` → session `revokedAt`, all refresh tokens for session revoked, audit `SESSION_REVOKED`.

## API overview

Base URL: **`/api/v1`**.

| Area | Methods |
|------|---------|
| Auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/logout-all`, `GET /auth/me`, `GET /auth/login-history` |
| Email | `POST /auth/verify-email/request`, `POST /auth/verify-email/confirm` |
| Password | `POST /auth/password/forgot`, `/reset`, `/change` |
| Sessions | `GET /sessions`, `DELETE /sessions/:id`, `DELETE /sessions` |
| Apps | `POST/GET/PATCH/DELETE /apps` |
| Admin | `GET/PATCH /admin/users…`, `GET /admin/audit`, `GET /admin/security-events` |
| API keys | `POST/GET/DELETE /api-keys…` |
| System | `GET /health`, `/ready`, `/live` |
| OAuth scaffold | `GET /oauth/metadata` |

List endpoints support `page`, `pageSize`, `sort`, `order`, `q` where implemented.

## Local setup

**Prerequisites**: Node 20+, pnpm 9+, Docker (for Postgres/Redis).

```bash
cp .env.example .env
# Edit .env — set JWT_SECRET (≥32 chars) and DATABASE_URL

docker compose up -d postgres redis
pnpm install
pnpm db:deploy
pnpm --filter @miniauth/db exec prisma db seed
# Optional: set SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD in .env before seed

pnpm dev
```

- **API**: `http://localhost:3001`
- **Web**: `http://localhost:3000`
- **Worker** (emails): run `pnpm dev:worker` in another terminal.

### Scripts

| Script | Purpose |
|--------|---------|
| `pnpm dev` | API + web + worker (parallel) |
| `pnpm build` | Build all packages |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` | Quality gates |
| `pnpm db:generate` | Prisma client |
| `pnpm db:migrate` | Dev migrations |
| `pnpm db:deploy` | Prod-like `migrate deploy` |

## Environment variables

See **`.env.example`**. Critical:

- `DATABASE_URL`, `REDIS_URL`
- `JWT_SECRET` (≥32 characters), `JWT_ISSUER`
- `NEXT_PUBLIC_API_URL` (browser → API)
- `WEB_ORIGIN` / `PUBLIC_WEB_URL` for CORS and email links

## Testing strategy

- **Unit**: crypto hashing, login throttle, password policy (`packages/auth`, `packages/crypto`).
- **Integration**: `RUN_INTEGRATION=1` enables Fastify `inject` tests against real Redis/Postgres (used in CI after `db:deploy`).
- **E2E**: Playwright smoke (`apps/web/e2e`); run `pnpm --filter @miniauth/web exec playwright install` once, then `pnpm test:e2e`.

## Screenshots

_Add screenshots of Dashboard, Applications, and Admin console here for your portfolio._

## Scaling considerations

- Move login throttling from in-memory map to **Redis** for horizontal API replicas.
- Separate **read replicas** for audit/security queries.
- **Partition** or archive `AuditLog` / `LoginAttempt` by time.
- Use **connection pooling** (PgBouncer) and tune Argon2 cost for your CPU budget.

## Future improvements

- Full OAuth2 authorization server (authorize + token endpoints) with PAR/DPoP options.
- Organizations / tenants, SCIM, WebAuthn.
- Step-up MFA (TOTP) with recovery codes.
- Device binding and refresh-token reuse detection across families.

---

Built with Fastify, Prisma, Next.js, Tailwind, BullMQ, and strict TypeScript across packages.
