<#
.SYNOPSIS
    Делает дамп локального PostgreSQL и архивирует загруженные файлы.

.DESCRIPTION
    pg_dump выполняется через docker compose на живом контейнере, поэтому
    останавливать приложение не нужно. Файлы старше KeepDays удаляются.

.PARAMETER DistDir
    Каталог сборки, где лежит docker-compose.local-pg.yml.

.PARAMETER OutDir
    Куда складывать бэкапы. По умолчанию %USERPROFILE%\receiptbook-backups.

.PARAMETER KeepDays
    Сколько дней хранить бэкапы. По умолчанию 14.

.PARAMETER Database
    Имя базы. По умолчанию receiptbook.

.PARAMETER DbUser
    Пользователь базы. По умолчанию receiptbook.
#>
[CmdletBinding()]
param(
    [string]$DistDir = (Split-Path -Parent $PSScriptRoot),
    [string]$OutDir = (Join-Path $env:USERPROFILE "receiptbook-backups"),
    [int]$KeepDays = 14,
    [string]$Database = "receiptbook",
    [string]$DbUser = "receiptbook"
)

$ErrorActionPreference = "Stop"

$composeFile = Join-Path $DistDir "docker-compose.local-pg.yml"
if (-not (Test-Path $composeFile)) {
    throw "Не найден $composeFile"
}

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$dumpFile = Join-Path $OutDir "postgres-$stamp.sql"

# pg_dump через cmd.exe: так байты не проходят через кодировку PowerShell.
$pgDump = 'docker compose -f "{0}" exec -T postgres pg_dump -U {1} -d {2} > "{3}"' -f `
    $composeFile, $DbUser, $Database, $dumpFile
cmd.exe /c $pgDump
if ($LASTEXITCODE -ne 0) {
    throw "pg_dump завершился с кодом $LASTEXITCODE"
}

$dumpSize = (Get-Item $dumpFile).Length
Write-Host "Дамп базы: $dumpFile ($([math]::Round($dumpSize / 1KB, 1)) КБ)"

$uploads = Join-Path $env:USERPROFILE ".receiptbook\uploads"
if (Test-Path $uploads) {
    $archive = Join-Path $OutDir "uploads-$stamp.zip"
    Compress-Archive -Path (Join-Path $uploads "*") -DestinationPath $archive -Force
    Write-Host "Архив uploads: $archive"
} else {
    Write-Host "Каталог uploads не найден, пропускаю"
}

$old = Get-ChildItem $OutDir -File |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$KeepDays) }
foreach ($file in $old) {
    Remove-Item $file.FullName -Force
    Write-Host "Удалён старый бэкап: $($file.Name)"
}

Write-Host "Бэкап завершён: $OutDir"
