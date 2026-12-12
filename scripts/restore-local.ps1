param(
    [string]$Archive
)

$ErrorActionPreference = "Stop"

if (-not $Archive) {
    $Archive = Get-ChildItem (Join-Path (Get-Location) "backups\receiptbook-h2-*.zip") `
        -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime -Descending |
        Select-Object -First 1 -ExpandProperty FullName
}
if (-not $Archive) {
    throw "Usage: restore-local.ps1 -Archive <backup.zip>"
}

$dbDir = Join-Path $env:USERPROFILE ".receiptbook\db"
Write-Host "Stop the application before restoring H2."
New-Item -ItemType Directory -Force -Path $dbDir | Out-Null
Expand-Archive -Path $Archive -DestinationPath $dbDir -Force
Write-Host "Restored: $dbDir"
