@echo off
rem Скопируйте этот файл в %USERPROFILE%\.receiptbook\selfhosting.env.cmd
rem (это делает first-run.ps1) и заполните свои значения.
rem Файл не коммитится: это локальные секреты.

rem Администратор создаётся при первом запуске. Без этих двух переменных
rem приложение не стартует — так и задумано.
rem Пароль: минимум 12 символов и не словарный (change-me-too не подойдёт).
set "APP_ADMIN_EMAIL="
set "APP_ADMIN_PASSWORD="

rem Подключение к локальному Postgres (docker-compose.local-pg.yml).
set "APP_DB_URL=jdbc:postgresql://localhost:5433/receiptbook"
set "APP_DB_USER=receiptbook"
set "APP_DB_PASSWORD=receiptbook"

rem Пароль того же Postgres для docker compose.
rem ВНИМАНИЕ: если том receiptbook-pg уже создан, смена пароля здесь
rem не изменит пароль в базе — нужно пересоздать том или сменить пароль в SQL.
set "POSTGRES_PASSWORD=receiptbook"
