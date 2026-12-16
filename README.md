# Ittifaq

Ittifaq is a classifieds marketplace inspired by Dubizzle/OLX. It is a full-stack application with a Django REST API, a Next.js web frontend, PostgreSQL, Redis/Valkey, and S3-compatible image storage on Cloudflare R2.

The product covers browsing and searching listings, seller profiles, chat, orders, payments, reviews, favorites, inquiries, notifications, phone/OTP and password authentication, and role-based seller verification.

## Current stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4 |
| Backend | Django 6.1, Django REST Framework, Channels/Daphne, Gunicorn |
| Database | PostgreSQL 18 (local Docker or hosted Neon) |
| Cache / realtime | Redis/Valkey 9; in-memory fallback on Vercel |
| Media | Cloudflare R2 (S3-compatible) |
| Auth | RS256 JWT access tokens, rotating refresh-token families, session versioning |
| Email/SMS | Resend (password reset), TextBee (OTP) |
| Deployment | Docker Compose locally; Vercel multi-service deployment in production |

Historical/aspirational architecture notes are in `docs/TECH_STACK.md`; the table above reflects the code that is actually implemented.

## Repository layout

```text
.
├── backend/
│   ├── ittifaq/                 # Django project settings, URLs, ASGI/WSGI, middleware
│   │   ├── settings/
│   │   │   ├── base.py          # Shared settings, .env loading, DB/cache/R2/JWT config
│   │   │   ├── dev.py           # DEBUG=True local settings
│   │   │   └── prod.py          # Host/proxy hardening, Vercel-safe JWT/cache settings
│   │   ├── asgi.py              # ASGI app, including Channels WebSocket routing
│   │   ├── middleware.py        # Re-adds trailing slashes stripped by Vercel
│   │   └── urls.py              # /health, /.well-known/jwks.json, /api/v1/
│   ├── marketplace/             # Main Django app
│   │   ├── api/                 # DRF viewsets, serializers, permissions, throttling, image endpoints
│   │   ├── auth/                # JWT keys, authentication class, token issue/refresh/revocation
│   │   ├── management/commands/ # seed_dev, seed_listings, seed_reviews
│   │   ├── migrations/          # Schema history through 0014_partial_indexes
│   │   ├── models/              # Users, listings, orders, chat, reviews, tokens, notifications, etc.
│   │   ├── services/            # Image, email, chat, order, review, trust, notification logic
│   │   └── tests/               # Django test suite
│   ├── Dockerfile               # dev and prod targets
│   └── requirements.txt
├── frontend/
│   ├── src/app/                 # App Router pages
│   ├── src/components/          # UI, auth, account, messages, notifications, settings
│   ├── src/lib/                 # API client, marketplace/reviews data helpers, cart/favorites
│   ├── Dockerfile               # deps, dev, builder, standalone runner targets
│   ├── next.config.ts
│   └── package.json
├── docs/
│   ├── database-structure.md    # Current table-by-table schema reference
│   ├── legacy-schema.sql        # Legacy schema reference
│   └── TECH_STACK.md            # Historical architecture notes
├── docker-compose.yml           # Full local stack
├── docker-compose.dev.yml       # Dev overlay with bind mounts and Daphne
├── vercel.json                  # Vercel services, bindings, rewrites
├── .env.example                 # Documented environment variables
└── .gitignore
```

## Architecture

### Local request flow

```text
Browser
  ├─ /api/v1/*  → Next.js server or browser fetch → backend:8000 → Django
  └─ /*         → frontend:3000 (Next.js)
```

- `NEXT_PUBLIC_API_BASE` controls browser-side API calls. In Docker it defaults to `http://localhost:8000/api/v1`.
- `API_BASE` controls server-side Next.js fetches inside Docker and defaults to `http://backend:8000/api/v1`.
- `INTERNAL_API_KEY`, when set, is sent as `X-Ittifaq-Internal-Key` so server-side reads can bypass per-IP throttles.

### Vercel request flow

```text
Public request
  ├─ /api/:path*          → backend service
  ├─ /health/:path*       → backend service
  ├─ /.well-known/:path*  → backend service
  ├─ /ws/:path*           → backend service
  └─ everything else      → frontend service
```

- `vercel.json` defines two services: `backend` and `frontend`.
- The frontend has a service binding to the backend exposed as `BACKEND_URL`. Do not set `BACKEND_URL` manually.
- `NEXT_PUBLIC_API_BASE` should be unset on Vercel so browser calls use the same-origin `/api/v1` rewrite.
- Server-side marketplace fetches derive the public origin from `x-forwarded-host`/`host` and append `/api/v1`; `reviews.ts` remains client-safe and uses env-based URLs only.
- Vercel strips trailing slashes from backend paths. `BackendTrailingSlashMiddleware` re-adds `/` internally for `/api/`, `/health`, and `/ws/` paths. Clients should still call trailing-slash URLs such as `/api/v1/listings/`.
- `trailingSlash` is intentionally not set in `vercel.json`; enabling it previously caused redirect loops.

## Prerequisites

- Docker and Docker Compose (recommended for local development), or:
  - Python 3.12+ (Docker backend image uses Python 3.14)
  - Node.js 23+ and pnpm 11.28.4
  - PostgreSQL 18 and Redis/Valkey 9
- A Cloudflare R2 bucket for image uploads.
- Optional hosted services: Neon Postgres, Resend, TextBee.

## Quick start with Docker

1. Create the environment file:

   ```bash
   cp .env.example .env
   ```

2. Set at least these values in `.env`:

   ```dotenv
   POSTGRES_PASSWORD=some-local-password
   DJANGO_SECRET_KEY=some-long-random-secret
   ```

3. Start the stack:

   ```bash
   docker compose up --build
   ```

   Services:

   - Frontend: <http://localhost:3000>
   - Backend API: <http://localhost:8000/api/v1/>
   - Health check: <http://localhost:8000/health/>
   - PostgreSQL: `localhost:5433`
   - Redis/Valkey: `localhost:6379`

4. Apply migrations and seed development data:

   ```bash
   docker compose exec backend python manage.py migrate
   docker compose exec backend python manage.py seed_dev --reset
   docker compose exec backend python manage.py seed_listings
   docker compose exec backend python manage.py seed_reviews
   ```

   `seed_dev` refuses to run when `DEBUG=False` unless `--force` is passed. It also refuses to overwrite an existing database unless `--reset` is passed.

### Dev overlay

For bind-mounted source code and Daphne with WebSocket support:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

## Local development without Docker

Backend:

```bash
python -m venv backend/.venv
source backend/.venv/bin/activate
pip install -r backend/requirements.txt

export DJANGO_SETTINGS_MODULE=ittifaq.settings.dev
python backend/manage.py migrate
python backend/manage.py runserver 0.0.0.0:8000
```

Django loads the repository-root `.env` automatically in `backend/ittifaq/settings/base.py`.

Frontend:

```bash
pnpm --dir frontend install
pnpm --dir frontend dev
```

For browser API calls during local frontend development, set `NEXT_PUBLIC_API_BASE=http://localhost:8000/api/v1` in the frontend environment. For server-side fetches, set `API_BASE=http://localhost:8000/api/v1` or rely on the same-origin rewrite when running behind Vercel.

## Environment variables

All settings are documented in `.env.example`. The most important groups are below.

### Core

| Variable | Purpose |
| --- | --- |
| `DJANGO_SECRET_KEY` | Django secret key; required in production |
| `DJANGO_DEBUG` | `1` enables debug mode; production settings force `DEBUG=False` |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated Django hosts; Vercel hosts are added automatically |
| `CORS_ALLOWED_ORIGINS` | Comma-separated browser origins allowed by CORS |
| `CSRF_TRUSTED_ORIGINS` | Comma-separated origins trusted for CSRF |
| `FRONTEND_BASE_URL` | Public frontend origin used in password-reset emails |
| `INTERNAL_API_KEY` | Shared secret for Next.js server reads; sent as `X-Ittifaq-Internal-Key` |
| `DEFAULT_PHONE_REGION` | Default phone region; `EG` by default |

### Database and cache

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Hosted Postgres URL; takes precedence over `POSTGRES_*` |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_PORT` | Local/Docker Postgres connection |
| `REDIS_URL` | Redis/Valkey URL; local/Docker values are ignored on Vercel |
| `NUM_PROXIES` | Number of trusted proxies used when resolving client IPs |

`DATABASE_URL` is parsed in `backend/ittifaq/settings/base.py`. Query-string options such as `sslmode=require` are preserved; non-local hosts default to `sslmode=require`.

### Auth

| Variable | Purpose |
| --- | --- |
| `JWT_PRIVATE_KEY` | Stable RS256 private key as a PEM string; `\n` escapes are accepted |
| `JWT_KEYS_DIR` | Directory for generated local keys; defaults to `backend/keys/` |
| `JWT_ALLOW_EPHEMERAL_KEYS` | Allow generating a key when none exists |
| `JWT_ALGORITHM` | Defaults to `RS256` |
| `JWT_ISSUER`, `JWT_AUDIENCE` | Token claims; default to `ittifaq` and `ittifaq-api` |
| `JWT_ACCESS_TTL_SECONDS` | Access-token lifetime; default `900` |
| `JWT_REFRESH_TTL_SECONDS` | Refresh-token lifetime; default `1209600` |
| `JWT_REFRESH_ABSOLUTE_TTL_SECONDS` | Absolute refresh-family lifetime; default `2592000` |
| `JWT_REFRESH_GRACE_SECONDS` | Short reuse grace window; default `15` |
| `JWT_CHECK_REVOCATION` | Enable session/family revocation checks |

On Vercel, keys are written to `/tmp/ittifaq-jwt-keys` and ephemeral keys are allowed. Without a stable `JWT_PRIVATE_KEY`, tokens are invalidated on cold starts. Set `JWT_PRIVATE_KEY` in production.

### Images

| Variable | Purpose |
| --- | --- |
| `R2_ACCOUNT_ID` or `Account_ID` | Cloudflare account ID |
| `R2_ENDPOINT` or `S3_Endpoint` | S3-compatible endpoint URL |
| `R2_ACCESS_KEY_ID` or `Access_Key_ID` | R2 access key ID |
| `R2_SECRET_ACCESS_KEY` or `Secret_Access_Key` | R2 secret access key |
| `R2_BUCKET` | Bucket name; default `images-storage` |
| `R2_PUBLIC_URL` | Optional public base URL for direct image URLs |
| `R2_MAX_UPLOAD_BYTES` | Max upload size; default `8388608` |
| `R2_PRESIGN_TTL_SECONDS` | Presigned URL lifetime; default `300` |

Allowed upload content types are `image/jpeg`, `image/png`, and `image/webp`. If any required R2 value is missing, image endpoints return `Image storage is not configured.`

### SMS and email

| Variable | Purpose |
| --- | --- |
| `TEXTBEE_API_KEY`, `TEXTBEE_DEVICE_ID`, `TEXTBEE_BASE_URL` | TextBee OTP delivery |
| `OTP_TTL_SECONDS`, `OTP_MAX_ATTEMPTS` | OTP lifetime and attempt limit |
| `RESEND_API_KEY` | Resend API key for password-reset email |
| `PASSWORD_RESET_FROM_EMAIL` | From address for password-reset email |
| `PASSWORD_RESET_TTL_SECONDS` | Reset-token lifetime; default `1800` |
| `PASSWORD_RESET_MAX_REQUESTS` | Reset request limit |

### Frontend

| Variable | Purpose |
| --- | --- |
| `API_BASE` | Server-side API base used by Next.js in Docker |
| `NEXT_PUBLIC_API_BASE` | Browser API base; leave unset on Vercel |
| `BACKEND_URL` | Injected by the Vercel service binding; do not set manually |

## Database

The current schema is documented in `docs/database-structure.md`. Main tables include:

- `users`, `role_assignments`, `seller_profiles`
- `categories`, `listings`, `stored_images`, `listing_images`
- `orders`, `payments`, `reviews`, `listing_favorites`, `listing_inquiries`
- `conversations`, `conversation_messages`, `conversation_reads`, `user_blocks`, `message_reports`
- `notifications`, `phone_otps`, `password_reset_tokens`
- `refresh_token_families`, `refresh_tokens`, `audit_events`

Apply migrations with:

```bash
docker compose exec backend python manage.py migrate
```

Create a migration after model changes with:

```bash
docker compose exec backend python manage.py makemigrations marketplace
```

### Hosted database

The current production database is a Neon Postgres project:

- Project ID: `orange-grass-24614908`
- Region: `aws-eu-central-1`
- Database: `ittifaq`
- Role: `ittifaq_owner`

Set `DATABASE_URL` in the environment where Django runs. The Neon project was created in a personal Neon organization, so it will not appear inside the Vercel project's Neon integration list; set the Vercel environment variable manually.

## API overview

Base URL: `/api/v1/`

### Health and auth keys

| Endpoint | Purpose |
| --- | --- |
| `GET /health/` | Health check |
| `GET /.well-known/jwks.json` | Public JWKS for access-token verification |

### Authentication

| Endpoint | Purpose |
| --- | --- |
| `POST /auth/register/` | Register a user |
| `POST /auth/otp/request/` | Request a phone OTP |
| `POST /auth/otp/verify/` | Verify a phone OTP |
| `POST /auth/password/login/` | Password login |
| `POST /auth/password/set/` | Set a password |
| `POST /auth/password/reset/request/` | Request a password reset |
| `POST /auth/password/reset/confirm/` | Confirm a password reset |
| `POST /auth/refresh/` | Rotate/refresh access token |
| `POST /auth/logout/` | Log out current session |
| `POST /auth/logout-all/` | Log out all sessions |
| `GET /auth/me/` | Current user |
| `POST /auth/roles/` | Grant a role |
| `POST /auth/sellers/<user_id>/verify/` | Verify a seller |

### Resources

DRF routers expose:

- `/categories/`
- `/listings/`
- `/conversations/`
- `/inquiries/`
- `/blocks/`
- `/notifications/`
- `/orders/`
- `/payments/`
- `/reviews/`
- `/sellers/`
- `/users/`

### Images

| Endpoint | Purpose |
| --- | --- |
| `POST /images/` | Upload an image |
| `POST /images/presign/` | Create a presigned upload |
| `POST /images/<uuid>/confirm/` | Confirm a presigned upload |
| `GET /images/<uuid>/` | Image metadata |
| `DELETE /images/<uuid>/delete/` | Delete an image |

## Authentication model

- Access tokens are RS256 JWTs signed with `JWT_PRIVATE_KEY` or a generated local key.
- Access tokens include `sub`, `sid`, `tv`, `iss`, `aud`, `iat`, `exp`, `jti`, and `typ` claims.
- Refresh tokens are stored as SHA-256 hashes in `refresh_tokens` and grouped into `refresh_token_families`.
- Refresh rotation includes a short reuse grace window backed by the cache.
- `token_version` on the user and session versioning allow global or per-session invalidation.
- The frontend keeps the access token in memory and uses a cookie-backed refresh endpoint to obtain a new one.

## Tests and checks

Backend:

```bash
docker compose exec backend python manage.py test marketplace --noinput
```

Frontend:

```bash
pnpm --dir frontend lint
pnpm --dir frontend build
pnpm --dir frontend exec tsc --noEmit
```

Known baseline issues:

- The full backend suite currently reports pre-existing failures/errors.
- `frontend/src/app/layout.tsx` has a pre-existing TypeScript error: `Cannot find name 'LayoutProps'`.
- Vercel warns that no Python version is pinned; the backend Docker image pins Python 3.14, while Vercel currently defaults to Python 3.12.

## Deployment

### Vercel

`vercel.json` defines the backend and frontend services, the frontend-to-backend binding, and rewrites for API, health, JWKS, WebSocket, and frontend traffic.

Set these environment variables on the Vercel project:

- `DJANGO_SECRET_KEY`
- `DATABASE_URL`
- `JWT_PRIVATE_KEY`
- `R2_ACCOUNT_ID`, `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`
- `INTERNAL_API_KEY`
- `FRONTEND_BASE_URL`
- `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`
- `RESEND_API_KEY`, `TEXTBEE_API_KEY`, `TEXTBEE_DEVICE_ID`

Do not set:

- `BACKEND_URL` — injected by the service binding.
- `NEXT_PUBLIC_API_BASE` — browser calls should use the same-origin `/api/v1` rewrite.
- A local/Docker `REDIS_URL` — Vercel ignores local Redis hosts and falls back to in-memory cache/channels.

Production settings automatically add Vercel preview/production hosts to `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS`, trust `X-Forwarded-Proto`, and disable `SECURE_SSL_REDIRECT` because Vercel terminates TLS.

### Docker production images

```bash
docker compose build backend frontend
```

The backend `prod` target runs Daphne with `ittifaq.settings.prod`. The frontend runner serves the Next.js standalone output.

## Troubleshooting

### Redirect loops

Do not enable `trailingSlash` in `vercel.json`. Vercel strips backend slashes; `BackendTrailingSlashMiddleware` handles the internal normalization.

### `Image storage is not configured.`

Check that the R2 endpoint, access key ID, secret access key, and bucket are set. The settings accept both `R2_*` names and the existing `Account_ID`/`S3_Endpoint`/`Access_Key_ID`/`Secret_Access_Key` names.

### Login fails on Vercel with 500

Check that:

- `DATABASE_URL` is set and reachable.
- `DJANGO_SECRET_KEY` is set.
- `JWT_PRIVATE_KEY` is set, or ephemeral `/tmp` keys are allowed.
- `REDIS_URL` is not pointing at a local/Docker Redis host.

### Live frontend shows no listings or categories

Check that:

- The backend API itself returns data at `/api/v1/listings/` and `/api/v1/categories/`.
- The Vercel frontend-to-backend binding exists.
- `INTERNAL_API_KEY` matches between frontend and backend if it is set.
- `NEXT_PUBLIC_API_BASE` is unset on Vercel.
- The deployed build includes the current `frontend/src/lib/marketplace.ts` server-fetch logic.

### JWT tokens stop working after redeploy

Set a stable `JWT_PRIVATE_KEY`. Without it, Vercel generates an ephemeral key in `/tmp`, so previously issued tokens cannot be verified after a cold start.

## Additional documentation

- `docs/database-structure.md` — current schema and relationships.
- `docs/legacy-schema.sql` — legacy schema reference.
- `docs/TECH_STACK.md` — historical architecture notes and phased service ideas.
