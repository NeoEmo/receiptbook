@echo off
setlocal enableextensions

rem Скрипт может лежать в scripts/selfhosting или dist/selfhosting,
rem а jar — в dist (или рядом). Находим каталог приложения.
set "APP_DIR=%~dp0"
if not exist "%APP_DIR%receiptbook.jar" if exist "%APP_DIR%..\receiptbook.jar" set "APP_DIR=%APP_DIR%.."
if not exist "%APP_DIR%receiptbook.jar" if exist "%APP_DIR%..\..\dist\receiptbook.jar" set "APP_DIR=%APP_DIR%..\..\dist"
cd /d "%APP_DIR%"

rem Переменные окружения для локального self-hosting.
rem Основной файл: %USERPROFILE%\.receiptbook\selfhosting.env.cmd
rem (создаётся командой first-run.ps1). Старый путь рядом с jar тоже поддерживается.
if exist "%USERPROFILE%\.receiptbook\selfhosting.env.cmd" call "%USERPROFILE%\.receiptbook\selfhosting.env.cmd"
if exist "selfhosting.env.cmd" call "selfhosting.env.cmd"

if not defined APP_ADMIN_EMAIL (
	echo.
	echo ERROR: APP_ADMIN_EMAIL is not set.
	echo Run scripts\selfhosting\first-run.ps1 to create the config, or fill
	echo %%USERPROFILE%%\.receiptbook\selfhosting.env.cmd manually.
	echo.
	exit /b 1
)
if not defined APP_ADMIN_PASSWORD (
	echo.
	echo ERROR: APP_ADMIN_PASSWORD is not set.
	echo Run scripts\selfhosting\first-run.ps1 to create the config, or fill
	echo %%USERPROFILE%%\.receiptbook\selfhosting.env.cmd manually.
	echo.
	exit /b 1
)

where java >nul 2>nul
if errorlevel 1 (
	echo.
	echo ERROR: java not found in PATH. Install JDK 25 or add it to PATH.
	echo.
	exit /b 1
)

if not exist "logs" mkdir "logs"

:loop
echo [%DATE% %TIME%] starting receiptbook on 0.0.0.0:8080
java -Xmx512m -jar receiptbook.jar --spring.profiles.active=local-self-hosting --server.address=0.0.0.0 --server.port=8080 --logging.file.name=logs/app.log
echo [%DATE% %TIME%] process exited, restart in 5 seconds (Ctrl+C to stop)
timeout /t 5 /nobreak >nul
goto loop
