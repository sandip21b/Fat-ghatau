# TrimTrack

A secure, full-stack weight-loss tracking web app.

**Stack:** Next.js 14 (App Router) · NestJS 10 · Prisma + PostgreSQL · TypeScript · Tailwind · Recharts · Zod · Argon2 · httpOnly cookie auth with CSRF + refresh-token rotation.

---

## Features

- Register, log in, log out (Argon2id password hashing, brute-force rate limiting)
- Profile setup with auto-calculated BMI and daily calorie target (Mifflin–St Jeor + activity factor + weight-loss deficit)
- Food diary with meals, calories, macros, and a mock food-scan endpoint
- Water tracking with quick-add buttons and daily goal progress
- Steps tracking with 7-day history bar chart
- Weight logging with 30/90-day line chart
- Diet plans — 5 seeded public plans plus user-created plans, with one active at a time
- Reminders (data layer; cron worker is future work)
- Dashboard aggregating today's BMI, calories, water, steps, and active plan in one request

## Security model

- **Passwords** hashed with Argon2id (64 MB, 3 rounds). Never logged, never returned.
- **Sessions** are httpOnly + Secure + SameSite=Lax cookies. JavaScript cannot read tokens, so XSS cannot steal them.
- **Refresh tokens** are hashed in DB and rotated on every use. Reuse of a revoked token revokes the whole token family (theft detection).
- **CSRF** uses a double-submit cookie. State-changing requests must echo the `csrf_token` cookie in the `X-CSRF-Token` header.
- **Rate limiting** on login (5/min/IP) and registration (10/min/IP) via @nestjs/throttler.
- **SQL injection** is impossible — Prisma parameterizes every query.
- **XSS** is mitigated by React auto-escaping plus a strict CSP set by Helmet.
- **CORS** is explicit: only allow-listed origins via `FRONTEND_ORIGINS` env, `credentials: true`.
- **Security headers** via Helmet: CSP, HSTS (prod only), X-Frame-Options: DENY, X-Content-Type-Options, Referrer-Policy, Permissions-Policy.
- **Input validation** at the boundary with Zod schemas shared between client and server.
- **Secrets** live in `.env` files (gitignored). The example files are checked in for reference only.
- **Sensitive logging** is scrubbed — request bodies on `/auth/*` are never written to logs.

---

## Repo layout

```
trimtrack/
├─ apps/
│  ├─ api/          NestJS API
│  │  ├─ prisma/    schema, migrations, seed
│  │  └─ src/
│  │     ├─ auth/         register, login, logout, refresh, /me
│  │     ├─ profile/      profile CRUD (recalculates calorie target)
│  │     ├─ metrics/      BMI + calorie formulas
│  │     ├─ food/         CRUD + daily totals + scan mock
│  │     ├─ water/        CRUD + daily total
│  │     ├─ steps/        upsert by day + 7-day history
│  │     ├─ weight/       log + 30-day history
│  │     ├─ diet-plans/   list, create, activate, deactivate
│  │     ├─ reminders/    CRUD + enable toggle
│  │     ├─ dashboard/    aggregate "today" + history summary
│  │     ├─ common/       guards, pipes, decorators, filters
│  │     └─ prisma/       Prisma service
│  └─ web/          Next.js 14
│     ├─ app/
│     │  ├─ login/        /login
│     │  ├─ register/     /register
│     │  ├─ onboarding/   /onboarding (profile setup)
│     │  ├─ food/         /food
│     │  ├─ water/        /water
│     │  ├─ steps/        /steps
│     │  ├─ diet-plans/   /diet-plans
│     │  ├─ progress/     /progress (charts)
│     │  ├─ reminders/    /reminders
│     │  ├─ settings/     /settings
│     │  └─ page.tsx      / (dashboard)
│     ├─ components/      AppShell (navbar + auth guard)
│     └─ lib/             api client + auth context
└─ packages/
   └─ shared/             Zod schemas + constants shared by api & web
```

## API surface (all paths under `/api/v1`)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | — | Create account, set cookies |
| POST | `/auth/login` | — | Log in (rate limited) |
| POST | `/auth/refresh` | refresh cookie | Rotate session |
| POST | `/auth/logout` | session + CSRF | Revoke refresh, clear cookies |
| GET  | `/auth/me` | session | Current user + profile |
| GET  | `/profile` | session | Read profile |
| PUT  | `/profile` | session + CSRF | Upsert profile (recalculates calories) |
| GET  | `/metrics/bmi` | session | Current BMI |
| GET  | `/metrics/calorie-target` | session | Daily target + macros |
| GET  | `/food?date=YYYY-MM-DD` | session | Day's entries |
| GET  | `/food/totals?date=…` | session | Daily totals |
| POST | `/food` | session + CSRF | Add entry |
| PATCH | `/food/:id` | session + CSRF | Update entry |
| DELETE | `/food/:id` | session + CSRF | Delete entry |
| POST | `/food/scan` | session + CSRF | Mock scan endpoint |
| GET  | `/water?date=…` | session | Day's logs |
| GET  | `/water/total?date=…` | session | Day's total ml |
| POST | `/water` | session + CSRF | Add log |
| DELETE | `/water/:id` | session + CSRF | Delete log |
| GET  | `/steps?date=…` | session | Today's row |
| GET  | `/steps/history?days=7` | session | History |
| POST | `/steps` | session + CSRF | Upsert today |
| GET  | `/weight/history?days=30` | session | Weight series |
| POST | `/weight` | session + CSRF | Log weight |
| GET  | `/diet-plans` | session | Public + own plans |
| GET  | `/diet-plans/active` | session | Active plan |
| POST | `/diet-plans` | session + CSRF | Create plan |
| POST | `/diet-plans/:id/activate` | session + CSRF | Activate |
| DELETE | `/diet-plans/active` | session + CSRF | Deactivate |
| GET  | `/reminders` | session | List |
| POST | `/reminders` | session + CSRF | Create |
| PATCH | `/reminders/:id` | session + CSRF | Update/toggle |
| DELETE | `/reminders/:id` | session + CSRF | Delete |
| GET  | `/dashboard/today` | session | Aggregate "today" view |
| GET  | `/history/summary?days=30` | session | Weight/calories/steps series |

---

## Setup

### Prerequisites

- Node 20+
- pnpm 9 (`npm i -g pnpm`)
- PostgreSQL 14+ running locally (or Docker)

### 1. Clone and install

```bash
git clone <your-repo> trimtrack
cd trimtrack
pnpm install
```

### 2. Configure environment

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.local.example apps/web/.env.local
```

Then **edit `apps/api/.env`** and generate strong secrets:

```bash
# bash — generate two 64-byte hex secrets
openssl rand -hex 64
openssl rand -hex 64
```

Paste them into `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET`. Update `DATABASE_URL` to match your local Postgres.

### 3. Database

Create the database, run migrations, and seed diet plans:

```bash
# create the db
createdb trimtrack

# generate Prisma client + apply schema
pnpm --filter @trimtrack/api prisma migrate dev --name init

# seed the public diet plans
pnpm --filter @trimtrack/api prisma db seed
```

### 4. Run both apps in dev

```bash
pnpm dev
```

`pnpm dev` compiles the `@trimtrack/shared` package first, then starts both apps in parallel. If you edit anything inside `packages/shared/`, run `pnpm build:shared` again (or `pnpm --filter @trimtrack/shared dev` for watch mode).

This boots:
- API at `http://localhost:4000/api/v1`
- Web at `http://localhost:3000`

Open `http://localhost:3000` and register a new account.

---

## Production deployment notes

**HTTPS is mandatory.** Terminate TLS at a reverse proxy (Nginx/Caddy/Cloudflare/Cloudways) in front of the Node process. Then:

1. Set `NODE_ENV=production`, `COOKIE_SECURE=true`, and a real `COOKIE_DOMAIN` in `apps/api/.env`.
2. Set `FRONTEND_ORIGINS=https://yourdomain.com` (comma-separated for multiple).
3. The API trusts `X-Forwarded-*` only when `NODE_ENV=production` (see `main.ts`). Ensure your proxy sets these correctly.
4. Run migrations against prod with `pnpm --filter @trimtrack/api prisma migrate deploy`.
5. Build with `pnpm build`. Start API with `pnpm --filter @trimtrack/api start` (or PM2/systemd). Start web with `pnpm --filter @trimtrack/web start` or deploy to Vercel.
6. Helmet enables HSTS automatically when `NODE_ENV=production` (1 year, preload).

**Caddy example** (auto-HTTPS):

```
api.yourdomain.com {
  reverse_proxy 127.0.0.1:4000
}
yourdomain.com {
  reverse_proxy 127.0.0.1:3000
}
```

**Nginx CSP** can be tightened further at the proxy if you serve the web from there too.

---

## Why cookies and not localStorage?

`localStorage` is readable by any JavaScript on the page — an XSS bug becomes account takeover. httpOnly cookies are invisible to JS, so the same bug only lets the attacker make requests *while the user has the page open*, never exfiltrate the credential. Combined with rotating refresh tokens and CSRF double-submit, this is the OWASP-recommended pattern for session auth.

## Testing the auth flow manually

```bash
# Register
curl -i -c cookies.txt -X POST http://localhost:4000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"a@b.com","password":"Passw0rd!"}'

# Read CSRF token from cookies.txt, then call a protected endpoint:
CSRF=$(grep csrf_token cookies.txt | awk '{print $7}')
curl -b cookies.txt -X PUT http://localhost:4000/api/v1/profile \
  -H "Content-Type: application/json" \
  -H "X-CSRF-Token: $CSRF" \
  -d '{"name":"Test","age":30,"gender":"MALE","heightCm":175,"weightKg":85,"goalWeightKg":75,"activityLevel":"MODERATELY_ACTIVE"}'
```

## Future work

- Cron worker for delivering reminders (web push or email)
- Real food database (USDA / Open Food Facts) backing `/food/scan`
- Mobile app or PWA install
- Wearable integration for steps (Google Fit / Apple HealthKit)

## License

MIT.
