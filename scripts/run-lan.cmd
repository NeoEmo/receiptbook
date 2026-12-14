@echo off
setlocal enableextensions
cd /d "%~dp0"

rem Переменные окружения для локального self-hosting:
rem APP_ADMIN_EMAIL, APP_ADMIN_PASSWORD, APP_DB_*, POSTGRES_PASSWORD.
rem Скопируйте selfhosting.env.example.cmd в selfhosting.env.cmd и заполните.
if exist "selfhosting.env.cmd" call "selfhosting.env.cmd"

if not defined APP_ADMIN_EMAIL (
	echo.
	echo ERROR: APP_ADMIN_EMAIL is not set.
	echo Create selfhosting.env.cmd from selfhosting.env.example.cmd and fill it.
	echo.
	exit /b 1
)
if not defined APP_ADMIN_PASSWORD (
	echo.
	echo ERROR: APP_ADMIN_PASSWORD is not set.
	echo Create selfhosting.env.cmd from selfhosting.env.example.cmd and fill it.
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
