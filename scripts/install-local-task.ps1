<#
.SYNOPSIS
    Регистрирует задачи планировщика Windows для локального self-hosting.

.DESCRIPTION
    Создаёт две задачи:
    - "ReceiptBook" — запуск приложения при входе пользователя;
    - "ReceiptBook Backup" — ежедневный дамп PostgreSQL и загрузок.

    Запускать из PowerShell от имени пользователя (не обязательно администратора),
    после `make dist`, когда в dist/ уже лежат run-lan.cmd и receiptbook.jar.

.PARAMETER DistDir
    Каталог сборки: там лежат jar, run-lan.cmd и docker-compose.local-pg.yml.
    По умолчанию — родительский каталог scripts/.

.PARAMETER TaskName
    Имя задачи для приложения.

.PARAMETER BackupTaskName
    Имя задачи для бэкапа.

.PARAMETER BackupTime
    Время ежедневного бэкапа, локальное. По умолчанию 04:00.

.PARAMETER SkipBackup
    Не регистрировать задачу бэкапа.
#>
[CmdletBinding()]
param(
    [string]$DistDir = (Split-Path -Parent $PSScriptRoot),
    [string]$TaskName = "ReceiptBook",
    [string]$BackupTaskName = "ReceiptBook Backup",
    [string]$BackupTime = "04:00",
    [switch]$SkipBackup
)

$ErrorActionPreference = "Stop"

$runScript = Join-Path $DistDir "run-lan.cmd"
$backupScript = Join-Path $PSScriptRoot "backup-local-task.ps1"

if (-not (Test-Path $runScript)) {
    throw "Не найден $runScript. Соберите dist: make dist (или .\gradlew.bat dist)."
}

$action = New-ScheduledTaskAction `
    -Execute "powershell.exe" `
    -Argument "-NoProfile -WindowStyle Hidden -Command `"& '$runScript'`"" `
    -WorkingDirectory $DistDir

$trigger = New-ScheduledTaskTrigger -AtLogOn

$settings = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit ([TimeSpan]::Zero) `
    -RestartCount 999 `
    -RestartInterval (New-TimeSpan -Minutes 1) `
    -MultipleInstances IgnoreNew

Register-ScheduledTask `
    -TaskName $TaskName `
    -Action $action `
    -Trigger $trigger `
    -Settings $settings `
    -Description "ReceiptBook: локальный self-hosting на PostgreSQL" `
    -Force | Out-Null

Write-Host "Задача '$TaskName' зарегистрирована: запуск при входе, рабочая папка $DistDir"

if (-not $SkipBackup) {
    if (-not (Test-Path $backupScript)) {
        throw "Не найден $backupScript"
    }

    $backupAction = New-ScheduledTaskAction `
        -Execute "powershell.exe" `
        -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$backupScript`" -DistDir `"$DistDir`"" `
        -WorkingDirectory $DistDir

    $backupTrigger = New-ScheduledTaskTrigger -Daily -At $BackupTime

    $backupSettings = New-ScheduledTaskSettingsSet `
        -AllowStartIfOnBatteries `
        -DontStopIfGoingOnBatteries `
        -StartWhenAvailable `
        -ExecutionTimeLimit (New-TimeSpan -Hours 1) `
        -MultipleInstances IgnoreNew

    Register-ScheduledTask `
        -TaskName $BackupTaskName `
        -Action $backupAction `
        -Trigger $backupTrigger `
        -Settings $backupSettings `
        -Description "ReceiptBook: ежедневный бэкап PostgreSQL и uploads" `
        -Force | Out-Null

    Write-Host "Задача '$BackupTaskName' зарегистрирована: ежедневно в $BackupTime"
}

Write-Host ""
Write-Host "Проверить:  Get-ScheduledTask -TaskName '$TaskName'"
Write-Host "Запустить:  Start-ScheduledTask -TaskName '$TaskName'"
Write-Host "Удалить:    Unregister-ScheduledTask -TaskName '$TaskName' -Confirm:`$false"
