# TrimTrack first-time setup for Windows.
# Run from VS Code task: "TrimTrack: First-time setup"
# Or manually:   powershell -ExecutionPolicy Bypass -File setup.ps1

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
Set-Location $root

function Step($msg) { Write-Host ""; Write-Host ">>> $msg" -ForegroundColor Cyan }
function OK($msg)   { Write-Host "    $msg" -ForegroundColor Green }
function Fail($msg) { Write-Host "    $msg" -ForegroundColor Red; exit 1 }

# ---- 0. Move .vscode config into place (idempotent) ----
Step "Setting up VS Code config"
if (-not (Test-Path "$root\.vscode")) { New-Item -ItemType Directory -Path "$root\.vscode" | Out-Null }
foreach ($f in @("settings.json", "tasks.json", "launch.json", "extensions.json")) {
    $src = Join-Path $root "vscode\$f"
    $dst = Join-Path $root ".vscode\$f"
    if ((Test-Path $src) -and -not (Test-Path $dst)) {
        Copy-Item $src $dst
        OK "Copied $f"
    }
}

# ---- 1. Check prerequisites ----
Step "Checking prerequisites"
function HasCmd($c) { (Get-Command $c -ErrorAction SilentlyContinue) -ne $null }
if (-not (HasCmd node))  { Fail "Node.js is not installed. Get it from https://nodejs.org (LTS / 20+)" }
$nodeVer = (node --version).TrimStart("v")
OK "Node $nodeVer"
if (-not (HasCmd pnpm))  {
    Write-Host "    pnpm not found — installing globally…" -ForegroundColor Yellow
    npm install -g pnpm
}
OK "pnpm $(pnpm --version)"
if (-not (HasCmd psql))  {
    Write-Host "    [warn] psql is not on PATH. Postgres might still be installed — make sure the service is running." -ForegroundColor Yellow
} else {
    OK "psql present"
}

# ---- 2. Install dependencies ----
Step "Installing npm dependencies (this can take a minute)"
pnpm install

# ---- 3. Env files ----
Step "Setting up .env files"
$apiEnv = Join-Path $root "apps\api\.env"
if (-not (Test-Path $apiEnv)) {
    Copy-Item (Join-Path $root "apps\api\.env.example") $apiEnv
    # Generate two strong secrets
    $bytes1 = New-Object byte[] 64; (New-Object System.Security.Cryptography.RNGCryptoServiceProvider).GetBytes($bytes1)
    $bytes2 = New-Object byte[] 64; (New-Object System.Security.Cryptography.RNGCryptoServiceProvider).GetBytes($bytes2)
    $secret1 = [BitConverter]::ToString($bytes1) -replace "-",""
    $secret2 = [BitConverter]::ToString($bytes2) -replace "-",""
    (Get-Content $apiEnv) `
        -replace 'ACCESS_TOKEN_SECRET=.*', "ACCESS_TOKEN_SECRET=`"$secret1`"" `
        -replace 'REFRESH_TOKEN_SECRET=.*', "REFRESH_TOKEN_SECRET=`"$secret2`"" |
        Set-Content $apiEnv
    OK "Created apps\api\.env with random secrets"
} else { OK "apps\api\.env already exists — leaving alone" }

$webEnv = Join-Path $root "apps\web\.env.local"
if (-not (Test-Path $webEnv)) {
    Copy-Item (Join-Path $root "apps\web\.env.local.example") $webEnv
    OK "Created apps\web\.env.local"
} else { OK "apps\web\.env.local already exists — leaving alone" }

# ---- 4. Postgres + DB ----
Step "Database setup"
Write-Host "    TrimTrack needs a Postgres database called 'trimtrack'." -ForegroundColor Gray
Write-Host "    Open apps\api\.env in the editor and set DATABASE_URL." -ForegroundColor Gray
Write-Host "    Example: postgresql://postgres:YOURPASSWORD@localhost:5432/trimtrack" -ForegroundColor Gray
Write-Host ""
$ans = Read-Host "    Have you set DATABASE_URL and is Postgres running? (y/n)"
if ($ans -ne "y") {
    Write-Host "    Stop here, edit apps\api\.env, then re-run this script." -ForegroundColor Yellow
    exit 0
}

Step "Building shared package"
pnpm --filter "@trimtrack/shared" build

Step "Running Prisma migrations"
pnpm --filter "@trimtrack/api" exec prisma migrate dev --name init

Step "Seeding diet plans"
pnpm --filter "@trimtrack/api" exec prisma db seed

# ---- 5. Done ----
Write-Host ""
Write-Host "All set." -ForegroundColor Green
Write-Host ""
Write-Host "Next: in VS Code press Ctrl+Shift+P -> Tasks: Run Task -> 'TrimTrack: Start dev (API + Web)'"
Write-Host "Or in this terminal: pnpm dev"
Write-Host "Then open http://localhost:3000"
