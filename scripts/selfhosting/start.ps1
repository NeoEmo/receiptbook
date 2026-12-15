<#
.SYNOPSIS
    Запускает локальный self-hosting ReceiptBook: Docker, PostgreSQL и приложение.

.DESCRIPTION
    Обычный запуск после перезагрузки компьютера. Скрипт идемпотентен:
    - поднимает Docker Desktop, если он ещё не запущен;
    - поднимает контейнер PostgreSQL и ждёт статус healthy;
    - если приложение уже отвечает на /actuator/health — ничего не перезапускает;
    - иначе запускает run-lan.cmd скрыто и ждёт, пока приложение ответит;
    - печатает адреса для ПК и телефона.

    Первичную настройку (конфиг, задачи планировщика) делает first-run.ps1.

.PARAMETER DistDir
    Каталог сборки с receiptbook.jar и docker-compose.local-pg.yml.
    По умолчанию определяется сам: dist рядом со скриптом или dist в корне репозитория.

.PARAMETER WaitSeconds
    Сколько секунд ждать Docker, PostgreSQL и приложение. По умолчанию 120.
#>
[CmdletBinding()]
param(
    [string]$DistDir,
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

function Test-Docker {
    & cmd.exe /c "docker info >nul 2>&1"
    return $LASTEXITCODE -eq 0
}

function Test-Health {
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:8080/actuator/health" -UseBasicParsing -TimeoutSec 3
        return $response.StatusCode -eq 200
    } catch {
        return $false
    }
}

function Get-PgHealth {
    $result = Invoke-Docker @("inspect", "-f", "{{.State.Health.Status}}", "receiptbook-pg")
    if ($result.ExitCode -ne 0) {
        return $null
    }
    return $result.Output
}

function Get-LanIp {
    # Берём только физические адаптеры (Ethernet/Wi-Fi): VPN-туннели и Hyper-V
    # тоже имеют IPv4, но телефону по этому адресу не дозвониться.
    $adapters = Get-NetAdapter -ErrorAction SilentlyContinue |
        Where-Object {
            $_.Status -eq "Up" -and
            ($_.MediaType -like "802.3*" -or $_.MediaType -like "*802.11*") -and
            $_.InterfaceDescription -notmatch "Hyper-V|Virtual|vEthernet|Loopback"
        } |
        Sort-Object ifIndex
    foreach ($adapter in $adapters) {
        $address = Get-NetIPAddress -InterfaceIndex $adapter.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue |
            Where-Object { $_.IPAddress -notlike "169.254.*" } |
            Select-Object -First 1
        if ($address) {
            return $address.IPAddress
        }
    }
    return $null
}

$DistDir = Resolve-DistDir $DistDir
$composeFile = Join-Path $DistDir "docker-compose.local-pg.yml"
$runCmd = Join-Path $DistDir "selfhosting\run-lan.cmd"
if (-not (Test-Path $runCmd)) {
    $runCmd = Join-Path $PSScriptRoot "run-lan.cmd"
}

if (-not (Test-Path $composeFile)) {
    throw "Не найден $composeFile"
}
if (-not (Test-Path $runCmd)) {
    throw "Не найден $runCmd"
}
if (-not (Get-Command java -ErrorAction SilentlyContinue)) {
    throw "java не найдена в PATH. Установите JDK 25 и добавьте его в PATH."
}

if (-not (Test-Docker)) {
    Write-Host "Docker не отвечает, запускаю Docker Desktop..."
    $dockerDesktop = "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    if (Test-Path $dockerDesktop) {
        Start-Process $dockerDesktop | Out-Null
    }
    $deadline = (Get-Date).AddSeconds($WaitSeconds)
    while (-not (Test-Docker)) {
        if ((Get-Date) -gt $deadline) {
            throw "Docker не запустился за $WaitSeconds с. Откройте Docker Desktop вручную и повторите."
        }
        Start-Sleep -Seconds 3
    }
}

Write-Host "Поднимаю PostgreSQL..."
$up = Invoke-Docker @("compose", "-f", $composeFile, "up", "-d")
if ($up.ExitCode -ne 0) {
    throw "docker compose up завершился с ошибкой: $($up.Output)"
}

$deadline = (Get-Date).AddSeconds($WaitSeconds)
while ($true) {
    $health = Get-PgHealth
    if ($health -eq "healthy") {
        break
    }
    if ((Get-Date) -gt $deadline) {
        throw "PostgreSQL не стал healthy за $WaitSeconds с (текущий статус: $health). Смотрите: docker logs receiptbook-pg"
    }
    Start-Sleep -Seconds 2
}

if (Test-Health) {
    Write-Host "Приложение уже запущено."
} else {
    Write-Host "Запускаю приложение..."
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c `"$runCmd`"" -WorkingDirectory $DistDir -WindowStyle Hidden | Out-Null
    $deadline = (Get-Date).AddSeconds($WaitSeconds)
    while (-not (Test-Health)) {
        if ((Get-Date) -gt $deadline) {
            throw "Приложение не ответило на http://localhost:8080/actuator/health за $WaitSeconds с. Лог: $(Join-Path $DistDir 'logs\app.log')"
        }
        Start-Sleep -Seconds 2
    }
}

$lanIp = Get-LanIp
Write-Host ""
Write-Host "ReceiptBook запущен."
Write-Host "  На этом ПК: http://localhost:8080"
if ($lanIp) {
    Write-Host "  С телефона: http://${lanIp}:8080"
}
Write-Host "  Лог:        $(Join-Path $DistDir 'logs\app.log')"
