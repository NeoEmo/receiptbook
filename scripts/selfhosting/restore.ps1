<#
.SYNOPSIS
    Восстанавливает локальную базу PostgreSQL из дампа, сделанного backup.ps1.

.DESCRIPTION
    Порядок действий:
    1. Находит дамп: указанный через -File или последний receiptbook-*.sql
       в %USERPROFILE%\receiptbook-backups.
    2. Делает страховочный дамп текущей базы (pre-restore-<время>.sql) в тот же каталог.
    3. Спрашивает подтверждение (кроме -Force).
    4. Останавливает приложение (java с receiptbook.jar и супервизор run-lan.cmd).
    5. Очищает схему public и заливает дамп через psql.
    6. Запускает приложение обратно через start.ps1 и ждёт health.
    7. Печатает число таблиц и версию Flyway из восстановленной базы.

.PARAMETER DistDir
    Каталог сборки. По умолчанию определяется сам.

.PARAMETER File
    Путь к SQL-дампу. Если не указан — берётся самый свежий receiptbook-*.sql из BackupDir.

.PARAMETER BackupDir
    Каталог с бэкапами. По умолчанию %USERPROFILE%\receiptbook-backups.

.PARAMETER Force
    Не спрашивать подтверждение.

.PARAMETER ContainerName
    Имя контейнера PostgreSQL. По умолчанию receiptbook-pg.

.PARAMETER Database
    Имя базы. По умолчанию receiptbook.

.PARAMETER DbUser
    Пользователь базы. По умолчанию receiptbook.

.PARAMETER WaitSeconds
    Сколько секунд ждать запуск приложения после восстановления. По умолчанию 120.
#>
[CmdletBinding()]
param(
    [string]$DistDir,
    [string]$File,
    [string]$BackupDir = (Join-Path $env:USERPROFILE "receiptbook-backups"),
    [switch]$Force,
    [string]$ContainerName = "receiptbook-pg",
    [string]$Database = "receiptbook",
    [string]$DbUser = "receiptbook",
    [int]$WaitSeconds = 120
)

$ErrorActionPreference = "Stop"

function Resolve-DistDir {
    param([string]$Value)
    if ($Value) {
        return (Resolve-Path $Value).Path
    }
    $parent = Split-Path -Parent $PSScriptRoot
    if (Test-Path (Join-Path $parent "receiptbook.jar")) {
        return $parent
    }
    $repoRoot = Split-Path -Parent $parent
    $dist = Join-Path $repoRoot "dist"
    if (-not (Test-Path $dist)) {
        throw "Не найден каталог dist: $dist. Соберите его: .\gradlew.bat dist (или make dist)."
    }
    return $dist
}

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

function Test-ContainerRunning {
    $state = Invoke-Docker @("inspect", "-f", "{{.State.Running}}", $ContainerName)
    return ($state.ExitCode -eq 0 -and $state.Output -eq "true")
}

function Test-Health {
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:8080/actuator/health" -UseBasicParsing -TimeoutSec 3
        return $response.StatusCode -eq 200
    } catch {
        return $false
    }
}

function Stop-App {
    $processes = Get-CimInstance Win32_Process | Where-Object {
        $_.ProcessId -ne $PID -and $_.CommandLine -and (
            $_.CommandLine -like "*run-lan.cmd*" -or $_.CommandLine -like "*receiptbook.jar*"
        )
    }
    foreach ($process in $processes) {
        Stop-Process -Id $process.ProcessId -Force -ErrorAction SilentlyContinue
    }
    # Дать приложению отпустить соединения с базой.
    Start-Sleep -Seconds 2
}

$DistDir = Resolve-DistDir $DistDir
if (-not (Test-ContainerRunning)) {
    throw "Контейнер $ContainerName не запущен. Сначала выполните scripts\selfhosting\start.ps1"
}

if (-not $File) {
    $latest = Get-ChildItem $BackupDir -Filter "receiptbook-*.sql" -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime -Descending |
        Select-Object -First 1
    if (-not $latest) {
        throw "В $BackupDir нет дампов receiptbook-*.sql. Сначала сделайте бэкап: backup.ps1"
    }
    $File = $latest.FullName
    Write-Host "Беру последний бэкап: $File"
}
if (-not (Test-Path $File)) {
    throw "Файл дампа не найден: $File"
}

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$safetyFile = Join-Path $BackupDir ("pre-restore-" + (Get-Date -Format "yyyyMMdd-HHmmss") + ".sql")
$pgDump = 'docker exec {0} pg_dump -U {1} -d {2} > "{3}"' -f $ContainerName, $DbUser, $Database, $safetyFile
cmd.exe /c $pgDump
if ($LASTEXITCODE -ne 0) {
    throw "Не удалось сделать страховочный дамп текущей базы (код $LASTEXITCODE)"
}
Write-Host "Страховочный дамп текущей базы: $safetyFile"

if (-not $Force) {
    Write-Host ""
    Write-Host "Текущая база будет заменена данными из:"
    Write-Host "  $File"
    $answer = Read-Host "Продолжить? (y/N)"
    if ($answer -notmatch '^[yYдД]') {
        Write-Host "Отменено."
        return
    }
}

Write-Host "Останавливаю приложение..."
Stop-App

Write-Host "Очищаю схему public..."
$drop = Invoke-Docker @(
    "exec", $ContainerName, "psql", "-U", $DbUser, "-d", $Database,
    "-v", "ON_ERROR_STOP=1",
    "-c", "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
)
if ($drop.ExitCode -ne 0) {
    throw "Не удалось очистить схему: $($drop.Output)"
}

Write-Host "Заливаю дамп..."
$restore = 'docker exec -i {0} psql -U {1} -d {2} -v ON_ERROR_STOP=1 < "{3}"' -f `
    $ContainerName, $DbUser, $Database, $File
cmd.exe /c $restore
if ($LASTEXITCODE -ne 0) {
    Write-Host "Восстановление завершилось с кодом $LASTEXITCODE."
    Write-Host "Страховочный дамп остался здесь: $safetyFile"
    Write-Host "Повторить можно командой: scripts\selfhosting\restore.ps1 -File `"$safetyFile`" -Force"
    throw "Восстановление из дампа не удалось"
}

$tables = (Invoke-Docker @(
    "exec", $ContainerName, "psql", "-U", $DbUser, "-d", $Database, "-t", "-A",
    "-c", "select count(*) from information_schema.tables where table_schema='public'"
)).Output
$flyway = (Invoke-Docker @(
    "exec", $ContainerName, "psql", "-U", $DbUser, "-d", $Database, "-t", "-A",
    "-c", "select version from flyway_schema_history order by installed_rank desc limit 1"
)).Output

Write-Host ""
Write-Host "Восстановлено: таблиц в public — $tables, версия Flyway — $flyway"

Write-Host "Запускаю приложение..."
& (Join-Path $PSScriptRoot "start.ps1") -DistDir $DistDir -WaitSeconds $WaitSeconds

Write-Host ""
Write-Host "Готово. Дамп: $File"
Write-Host "Страховочный дамп прежней базы: $safetyFile"
