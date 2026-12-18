# One-click launcher for the OnBoard demo on Windows (started by start-demo.cmd).
# Installs dependencies, creates .env, resets the demo data, builds once and starts the app.
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot

function Step([string]$message) {
  Write-Host ""
  Write-Host "==> $message" -ForegroundColor Cyan
}

function Fail([string]$message) {
  Write-Host ""
  Write-Host "ERROR: $message" -ForegroundColor Red
  exit 1
}

function Run([string]$command) {
  & cmd /c $command
  if ($LASTEXITCODE -ne 0) { Fail "'$command' failed (see the messages above)." }
}

Step "Checking Node.js"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Fail "Node.js is not installed. Install the LTS version from https://nodejs.org, then run start-demo.cmd again."
}
$major = [int]((& node -v).TrimStart("v").Split(".")[0])
if ($major -lt 20) { Fail "Node.js 20 or newer is required (found $(& node -v)). Install the LTS version from https://nodejs.org." }
Write-Host "Node.js $(& node -v)"

if (-not (Test-Path "node_modules")) {
  Step "Installing dependencies (first run only, a few minutes)"
  Run "npm install"
}

if (-not (Test-Path ".env")) {
  Step "Creating .env with a random session secret (GitHub in mock mode)"
  $chars = (48..57) + (65..90) + (97..122)
  $secret = -join (1..48 | ForEach-Object { [char]($chars | Get-Random) })
  (Get-Content ".env.example") -replace '^SESSION_SECRET=.*', "SESSION_SECRET=`"$secret`"" | Set-Content ".env"
}

Step "Resetting the demo data (users, systems, templates, 12 employees, orphaned access case)"
Run "npm run setup"

if (-not (Test-Path ".next\BUILD_ID")) {
  Step "Building the application (first run only, one or two minutes)"
  Run "npm run build"
}

Step "Starting OnBoard on http://localhost:3000 (close this window or press Ctrl+C to stop)"
Write-Host "Demo accounts (password Demo1234!): hr@onboard.local, it@onboard.local, admin@onboard.local" -ForegroundColor Yellow
# Open the browser a few seconds later, once the server is listening (not critical if it fails).
try {
  Start-Process powershell -WindowStyle Hidden -ArgumentList "-NoProfile", "-Command", "Start-Sleep -Seconds 6; Start-Process 'http://localhost:3000'"
} catch {
  Write-Host "Open http://localhost:3000 in your browser."
}
Run "npm start"
