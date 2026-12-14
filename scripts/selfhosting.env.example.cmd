@echo off
rem Скопируйте этот файл в selfhosting.env.cmd и заполните свои значения.
rem selfhosting.env.cmd не коммитится: это локальные секреты.

rem Администратор создаётся при первом запуске. Без этих двух переменных
rem приложение не стартует — так и задумано.
set "APP_ADMIN_EMAIL=admin@example.com"
set "APP_ADMIN_PASSWORD=change-me-please"

rem Подключение к локальному Postgres (docker-compose.local-pg.yml).
set "APP_DB_URL=jdbc:postgresql://localhost:5433/receiptbook"
set "APP_DB_USER=receiptbook"
set "APP_DB_PASSWORD=receiptbook"

rem Пароль того же Postgres для docker compose.
rem ВНИМАНИЕ: если том receiptbook-pg уже создан, смена пароля здесь
rem не изменит пароль в базе — нужно пересоздать том или сменить пароль в SQL.
set "POSTGRES_PASSWORD=receiptbook"
