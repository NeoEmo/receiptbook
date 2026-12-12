$ErrorActionPreference = "Stop"

$dbDir = Join-Path $env:USERPROFILE ".receiptbook\db"
if (-not (Test-Path $dbDir)) {
    Write-Error "H2 database directory not found: $dbDir"
}

$outDir = Join-Path (Get-Location) "backups"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$archive = Join-Path $outDir "receiptbook-h2-$stamp.zip"

Write-Host "Stop the application before backing up H2 to get a consistent copy."
Compress-Archive -Path (Join-Path $dbDir "*") -DestinationPath $archive
Write-Host "Backup created: $archive"
