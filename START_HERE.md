# Start here

This is a checklist for running TrimTrack from VS Code on Windows.

## 1. Open this folder in VS Code

In VS Code: **File → Open Folder** → select `X:\Fat-ghatau\Fat-ghatau\trimtrack`.

If prompted "Do you trust the authors?" — click **Yes, I trust the authors**.

## 2. Make sure you have the prerequisites

- **Node.js 20+** — https://nodejs.org (LTS installer)
- **PostgreSQL 14+** — https://www.postgresql.org/download/windows
  - During install, remember the password you set for the `postgres` user.
  - Make sure "PostgreSQL Server" service is running (open Services.msc to check).
- **pnpm** — the setup script below will install it automatically if missing.

Open a terminal in VS Code (**Ctrl + `**) and check:

```powershell
node --version    # should print v20.x.x or higher
psql --version    # should print "psql (PostgreSQL) 14.x" or higher
```

## 3. Run the one-time setup

In the VS Code terminal (still in this folder):

```powershell
powershell -ExecutionPolicy Bypass -File .\setup.ps1
```

The script will:

1. Copy VS Code configs (tasks, debug, settings) into `.vscode/`
2. Install all npm packages
3. Create `.env` files with strong random secrets
4. Build the shared package
5. **Pause and ask you to set `DATABASE_URL`** — edit `apps\api\.env`, change the password to the one you set during Postgres install
6. Run Prisma migrations and seed the diet plans

If anything fails, paste the error message — I'll fix it.

## 4. Start the app

After setup completes, you have two options:

**Option A — via VS Code task (recommended)**

Press **Ctrl + Shift + P** → type "Run Task" → pick **TrimTrack: Start dev (API + Web)**

**Option B — via terminal**

```powershell
pnpm dev
```

Both apps start in parallel:

- API: http://localhost:4000/api/v1
- Web: **http://localhost:3000** ← open this in your browser

## 5. Use the app

1. Visit http://localhost:3000 → you'll land on **Login**
2. Click **Register** → enter an email and password (min 8 chars, with upper, lower, number)
3. Fill in the **Onboarding** form (age, height, weight, goal weight, activity level)
4. Land on the **Dashboard** with your real BMI, calorie target, and macro split

From there: log food, water, steps; pick a diet plan; check **Progress** for charts after a few days of data.

## VS Code tips for this project

- **Ctrl + Shift + P → Tasks: Run Task** — every script is in there (start dev, build, migrate, seed, open Prisma Studio)
- **F5** — debug API and Web simultaneously with breakpoints
- **Recommended extensions** — VS Code will offer to install Prisma, ESLint, Tailwind, etc. on first open
- **Open Prisma Studio** (visual DB browser) via the task menu or `pnpm db:studio`

## When you need to stop the app

Press **Ctrl + C** in the terminal running `pnpm dev`.

## Common errors

| Error | Fix |
|---|---|
| `psql: command not found` | Add `C:\Program Files\PostgreSQL\16\bin` to your PATH, then restart VS Code |
| `connect ECONNREFUSED 127.0.0.1:5432` | Postgres service isn't running — open Services.msc and start "postgresql-x64-16" |
| `password authentication failed for user "postgres"` | Wrong password in `DATABASE_URL` inside `apps\api\.env` |
| `Error: P3009 migrate found failed migrations` | Drop and recreate the db: `dropdb trimtrack && createdb trimtrack`, then re-run the migrate task |
| `EADDRINUSE: address already in use :::4000` | Something else is on port 4000. Change `PORT=` in `apps\api\.env` |
