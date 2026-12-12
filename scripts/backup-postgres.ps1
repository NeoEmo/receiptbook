$ErrorActionPreference = "Stop"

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

$outDir = Join-Path (Get-Location) "backups"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$archive = Join-Path $outDir "receiptbook-postgres-$stamp.dump"

$arguments = @(
    "compose", "-f", "docker-compose.web.yml", "exec", "-T", "postgres",
    "pg_dump", "-U", $user, "-Fc", $db
)
Start-Process -FilePath "docker" -ArgumentList $arguments -NoNewWindow -Wait `
    -RedirectStandardOutput $archive
Write-Host "Backup created: $archive"
