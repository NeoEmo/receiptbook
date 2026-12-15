<#
.SYNOPSIS
    Первичная настройка и первый запуск локального self-hosting.

.DESCRIPTION
    Что делает:
    1. Проверяет, что собран dist (receiptbook.jar) и в PATH есть java.
    2. Готовит файл конфигурации %USERPROFILE%\.receiptbook\selfhosting.env.cmd
       из selfhosting.env.example.cmd. Если файла нет — создаёт и просит заполнить.
    3. Проверяет, что APP_ADMIN_EMAIL и APP_ADMIN_PASSWORD заполнены и пароль
       не короче 12 символов и не словарный (те же правила, что у сервера).
    4. Запускает start.ps1: Docker, PostgreSQL, приложение, health-check.
    5. С ключом -InstallTasks регистрирует задачи планировщика:
       ReceiptBook (запуск при входе) и ReceiptBook Backup (ежедневно в 04:00).
    6. Печатает адреса и данные для первого входа.

.PARAMETER DistDir
    Каталог сборки. По умолчанию определяется сам (dist рядом со скриптом или в корне репозитория).

.PARAMETER InstallTasks
    Зарегистрировать задачи планировщика Windows для автозапуска и бэкапа.

.PARAMETER BackupTime
    Время ежедневного бэкапа для -InstallTasks. По умолчанию 04:00.

.PARAMETER WaitSeconds
    Сколько секунд ждать запуск. По умолчанию 120.
#>
[CmdletBinding()]
param(
    [string]$DistDir,
    [switch]$InstallTasks,
    [string]$BackupTime = "04:00",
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

function Get-EnvValue {
    param([string]$Text, [string]$Name)
    $match = [regex]::Match($Text, '(?im)^\s*set\s+"' + [regex]::Escape($Name) + '=(.*)"\s*$')
    if ($match.Success) {
        return $match.Groups[1].Value.Trim()
    }
    return ""
}

function Test-Credentials {
    param([string]$Email, [string]$Password)
    if (-not $Email -or -not $Password) {
        throw "В selfhosting.env.cmd не заполнены APP_ADMIN_EMAIL и APP_ADMIN_PASSWORD."
    }
    if ($Password.Length -lt 12) {
        throw "APP_ADMIN_PASSWORD слишком короткий: минимум 12 символов."
    }
    $weak = @(
        "admin", "admin123", "administrator", "password", "password123",
        "change-me", "change-me-too", "password123456", "qwerty123456",
        "123456789012", "receiptbook", "receiptbook123"
    )
    if ($weak -contains $Password.ToLowerInvariant()) {
        throw "APP_ADMIN_PASSWORD слишком простой: придумайте пароль, которого нет в примерах и словарях."
    }
}

$DistDir = Resolve-DistDir $DistDir
$jar = Join-Path $DistDir "receiptbook.jar"
$envDir = Join-Path $env:USERPROFILE ".receiptbook"
$envFile = Join-Path $envDir "selfhosting.env.cmd"
$exampleFile = Join-Path $PSScriptRoot "selfhosting.env.example.cmd"

if (-not (Test-Path $jar)) {
    throw "Не найден $jar. Соберите сборку: make dist (или .\gradlew.bat dist) и повторите."
}
if (-not (Get-Command java -ErrorAction SilentlyContinue)) {
    throw "java не найдена в PATH. Установите JDK 25 и добавьте его в PATH."
}

if (-not (Test-Path $envFile)) {
    $legacyFile = Join-Path $DistDir "selfhosting.env.cmd"
    if (Test-Path $legacyFile) {
        New-Item -ItemType Directory -Force -Path $envDir | Out-Null
        Copy-Item -Force -Path $legacyFile -Destination $envFile
        Write-Host "Перенёс старый конфиг из $legacyFile в $envFile"
    } else {
        New-Item -ItemType Directory -Force -Path $envDir | Out-Null
        Copy-Item -Force -Path $exampleFile -Destination $envFile
        Write-Host ""
        Write-Host "Создан файл конфигурации: $envFile"
        Write-Host "Заполните APP_ADMIN_EMAIL и APP_ADMIN_PASSWORD и запустите first-run.ps1 снова."
        Write-Host "Пароль: минимум 12 символов и не словарный (change-me-too не подойдёт)."
        Write-Host ""
        exit 1
    }
}

$text = Get-Content -Path $envFile -Raw -Encoding UTF8
$email = Get-EnvValue -Text $text -Name "APP_ADMIN_EMAIL"
$password = Get-EnvValue -Text $text -Name "APP_ADMIN_PASSWORD"
Test-Credentials -Email $email -Password $password

Write-Host "Конфигурация: $envFile"
Write-Host "Администратор: $email"
Write-Host ""

& (Join-Path $PSScriptRoot "start.ps1") -DistDir $DistDir -WaitSeconds $WaitSeconds

if ($InstallTasks) {
    $taskDir = Join-Path $DistDir "selfhosting"
    if (-not (Test-Path (Join-Path $taskDir "start.ps1"))) {
        $taskDir = $PSScriptRoot
    }
    $startScript = Join-Path $taskDir "start.ps1"
    $backupScript = Join-Path $taskDir "backup.ps1"

    $startAction = New-ScheduledTaskAction `
        -Execute "powershell.exe" `
        -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$startScript`" -DistDir `"$DistDir`"" `
        -WorkingDirectory $DistDir
    $startTrigger = New-ScheduledTaskTrigger -AtLogOn
    $startSettings = New-ScheduledTaskSettingsSet `
        -AllowStartIfOnBatteries `
        -DontStopIfGoingOnBatteries `
        -ExecutionTimeLimit ([TimeSpan]::Zero) `
        -RestartCount 999 `
        -RestartInterval (New-TimeSpan -Minutes 1) `
        -MultipleInstances IgnoreNew
    Register-ScheduledTask `
        -TaskName "ReceiptBook" `
        -Action $startAction `
        -Trigger $startTrigger `
        -Settings $startSettings `
        -Description "ReceiptBook: локальный self-hosting, запуск при входе" `
        -Force | Out-Null

    $backupAction = New-ScheduledTaskAction `
        -Execute "powershell.exe" `
        -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$backupScript`"" `
        -WorkingDirectory $DistDir
    $backupTrigger = New-ScheduledTaskTrigger -Daily -At $BackupTime
    $backupSettings = New-ScheduledTaskSettingsSet `
        -AllowStartIfOnBatteries `
        -DontStopIfGoingOnBatteries `
        -StartWhenAvailable `
        -ExecutionTimeLimit (New-TimeSpan -Hours 1) `
        -MultipleInstances IgnoreNew
    Register-ScheduledTask `
        -TaskName "ReceiptBook Backup" `
        -Action $backupAction `
        -Trigger $backupTrigger `
        -Settings $backupSettings `
        -Description "ReceiptBook: ежедневный бэкап PostgreSQL и uploads" `
        -Force | Out-Null

    Write-Host ""
    Write-Host "Задачи планировщика зарегистрированы:"
    Write-Host "  ReceiptBook         — запуск при входе в Windows"
    Write-Host "  ReceiptBook Backup  — ежедневно в $BackupTime"
}

Write-Host ""
Write-Host "Первый вход: $email (администратор создаётся при первом запуске)."
Write-Host "Дальше после перезагрузки: scripts\selfhosting\start.ps1"
Write-Host "Бэкап: scripts\selfhosting\backup.ps1, восстановление: scripts\selfhosting\restore.ps1"
