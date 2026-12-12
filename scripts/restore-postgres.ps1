param(
    [string]$Archive
)

$ErrorActionPreference = "Stop"

if (-not $Archive) {
    $Archive = Get-ChildItem (Join-Path (Get-Location) "backups\receiptbook-postgres-*.dump") `
        -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime -Descending |
        Select-Object -First 1 -ExpandProperty FullName
}
if (-not $Archive) {
    throw "Usage: restore-postgres.ps1 -Archive <backup.dump>"
}

function Get-EnvValue([string]$name, [string]$defaultValue) {
    if (-not (Test-Path ".env")) {
        return $defaultValue
    }
    $line = Get-Content ".env" |
        Where-Object { $_ -match "^\s*$name\s*=" } |
        Select-Object -First 1
    if (-not $line) {
        return $defaultValue
    }
    return ($line -split "=", 2)[1].Trim()
}

$user = Get-EnvValue "POSTGRES_USER" "receiptbook"
$db = Get-EnvValue "POSTGRES_DB" "receiptbook"

$arguments = @(
    "compose", "-f", "docker-compose.web.yml", "exec", "-T", "postgres",
    "pg_restore", "-U", $user, "-d", $db, "--clean", "--if-exists"
)
Start-Process -FilePath "docker" -ArgumentList $arguments -NoNewWindow -Wait `
    -RedirectStandardInput $Archive
Write-Host "Restored from: $Archive"
