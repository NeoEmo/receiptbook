<#
.SYNOPSIS
    Останавливает локальный self-hosting ReceiptBook.

.DESCRIPTION
    Гасит приложение (java с receiptbook.jar) и его супервизор (cmd с run-lan.cmd),
    чтобы тот не перезапустил процесс через 5 секунд. Ждёт освобождения порта 8080.
    С ключом -IncludeDb дополнительно останавливает контейнер PostgreSQL:
    контейнер и том с данными сохраняются, start.ps1 поднимет его обратно.

    Идемпотентен: если приложение уже не запущено — просто сообщает об этом.

.PARAMETER DistDir
    Каталог сборки с docker-compose.local-pg.yml. По умолчанию определяется сам.

.PARAMETER IncludeDb
    Остановить также контейнер PostgreSQL.

.PARAMETER WaitSeconds
    Сколько секунд ждать освобождения порта 8080. По умолчанию 30.
#>
[CmdletBinding()]
param(
    [string]$DistDir,
    [switch]$IncludeDb,
    [int]$WaitSeconds = 30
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

function Get-AppProcesses {
    # Супервизор (cmd.exe) останавливаем первым, чтобы он не успел поднять новый java.
    return Get-CimInstance Win32_Process | Where-Object {
        $_.ProcessId -ne $PID -and $_.CommandLine -and (
            $_.CommandLine -like "*run-lan.cmd*" -or $_.CommandLine -like "*receiptbook.jar*"
        )
    } | Sort-Object @{ Expression = { if ($_.Name -eq "cmd.exe") { 0 } else { 1 } } }
}

$DistDir = Resolve-DistDir $DistDir

$processes = @(Get-AppProcesses)
if ($processes.Count -eq 0) {
    Write-Host "Приложение не запущено."
} else {
    Write-Host "Останавливаю приложение..."
    foreach ($process in $processes) {
        Stop-Process -Id $process.ProcessId -Force -ErrorAction SilentlyContinue
        Write-Host "  остановлен: $($process.Name) (pid $($process.ProcessId))"
    }

    $deadline = (Get-Date).AddSeconds($WaitSeconds)
    while ($true) {
        $listener = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
        if (-not $listener) {
            break
        }
        if ((Get-Date) -gt $deadline) {
            Write-Host "Порт 8080 всё ещё занят процессом pid $($listener.OwningProcess). Возможно, это другое приложение."
            exit 1
        }
        Start-Sleep -Seconds 1
    }
    Write-Host "Приложение остановлено, порт 8080 свободен."
}

if ($IncludeDb) {
    $composeFile = Join-Path $DistDir "docker-compose.local-pg.yml"
    if (-not (Test-Path $composeFile)) {
        throw "Не найден $composeFile"
    }
    $dockerInfo = Invoke-Docker @("info")
    if ($dockerInfo.ExitCode -ne 0) {
        Write-Host "Docker не запущен — PostgreSQL уже не работает."
    } else {
        Write-Host "Останавливаю PostgreSQL..."
        $stopResult = Invoke-Docker @("compose", "-f", $composeFile, "stop", "postgres")
        if ($stopResult.ExitCode -ne 0) {
            throw "docker compose stop завершился с ошибкой: $($stopResult.Output)"
        }
        Write-Host "PostgreSQL остановлен (данные в томе сохранены)."
    }
}

Write-Host ""
Write-Host "Запустить снова:  scripts\selfhosting\start.ps1"
Write-Host "Обновление версии: stop.ps1 -> .\gradlew.bat dist -> start.ps1"
