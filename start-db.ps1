# Starts the project-local PostgreSQL instance on port 5433 (idempotent).
$pg = 'C:\Program Files\PostgreSQL\18\bin'
$dataDir = Join-Path $PSScriptRoot '.pgdata'
$status = & "$pg\pg_ctl.exe" -D $dataDir status 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "PostgreSQL already running on port 5433." -ForegroundColor Green
} else {
    & "$pg\pg_ctl.exe" -D $dataDir -o '"-p 5433"' -l (Join-Path $dataDir 'server.log') start
    Write-Host "PostgreSQL started on port 5433." -ForegroundColor Green
}
