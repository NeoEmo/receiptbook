<#
.SYNOPSIS
    Делает дамп локальной базы PostgreSQL и (опционально) архив загруженных файлов.

.DESCRIPTION
    pg_dump выполняется через docker exec на работающем контейнере, поэтому
    останавливать приложение не нужно. Дамп содержит --clean --if-exists,
    то есть его можно восстановить через restore.ps1 поверх существующей базы.

    По умолчанию хранит 14 последних дней бэкапов в %USERPROFILE%\receiptbook-backups.
    Эту же команду вызывает задача планировщика ReceiptBook Backup.

.PARAMETER OutDir
    Куда складывать бэкапы. По умолчанию %USERPROFILE%\receiptbook-backups.

.PARAMETER KeepDays
    Сколько дней хранить бэкапы. По умолчанию 14.

.PARAMETER IncludeUploads
    Дополнительно заархивировать %USERPROFILE%\.receiptbook\uploads в zip.

.PARAMETER ContainerName
    Имя контейнера PostgreSQL. По умолчанию receiptbook-pg.

.PARAMETER Database
    Имя базы. По умолчанию receiptbook.

.PARAMETER DbUser
    Пользователь базы. По умолчанию receiptbook.
#>
[CmdletBinding()]
param(
    [string]$OutDir = (Join-Path $env:USERPROFILE "receiptbook-backups"),
    [int]$KeepDays = 14,
    [switch]$IncludeUploads,
    [string]$ContainerName = "receiptbook-pg",
    [string]$Database = "receiptbook",
    [string]$DbUser = "receiptbook"
)

$ErrorActionPreference = "Stop"

function Invoke-Docker {
    param([string[]]$DockerArgs)
    $previous = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        $output = & docker @DockerArgs 2>&1
        return [pscustomobject]@{
            ExitCode = $LASTEXITCODE
            Output = (($output | Out-String).Trim())
        }
    } finally {
        $ErrorActionPreference = $previous
    }
}

$state = Invoke-Docker @("inspect", "-f", "{{.State.Running}}", $ContainerName)
if ($state.ExitCode -ne 0 -or $state.Output -ne "true") {
    throw "Контейнер $ContainerName не запущен. Сначала выполните scripts\selfhosting\start.ps1"
}

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$dumpFile = Join-Path $OutDir "receiptbook-$stamp.sql"

# pg_dump через cmd.exe: так байты не проходят через кодировку PowerShell.
$pgDump = 'docker exec {0} pg_dump -U {1} -d {2} --clean --if-exists > "{3}"' -f `
    $ContainerName, $DbUser, $Database, $dumpFile
cmd.exe /c $pgDump
if ($LASTEXITCODE -ne 0) {
    throw "pg_dump завершился с кодом $LASTEXITCODE"
}

$dump = Get-Item $dumpFile
if ($dump.Length -lt 100) {
    throw "Дамп получился подозрительно маленьким ($($dump.Length) байт): $dumpFile"
}
Write-Host "Дамп базы: $dumpFile ($([math]::Round($dump.Length / 1KB, 1)) КБ)"

if ($IncludeUploads) {
    $uploads = Join-Path $env:USERPROFILE ".receiptbook\uploads"
    if (Test-Path $uploads) {
        $archive = Join-Path $OutDir "uploads-$stamp.zip"
        Compress-Archive -Path (Join-Path $uploads "*") -DestinationPath $archive -Force
        Write-Host "Архив uploads: $archive"
    } else {
        Write-Host "Каталог uploads не найден, пропускаю"
    }
}

$old = Get-ChildItem $OutDir -File |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$KeepDays) }
foreach ($file in $old) {
    Remove-Item $file.FullName -Force
    Write-Host "Удалён старый бэкап: $($file.Name)"
}

Write-Host "Бэкап завершён: $OutDir"
