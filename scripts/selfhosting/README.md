# Локальный self-hosting

Скрипты для запуска ReceiptBook на домашнем компьютере: приложение и PostgreSQL
в Docker, доступ по локальной сети (в том числе с телефона).

Полный гайд по настройке окружения, firewall и Tailscale —
[`docs/local-hosting.md`](../../docs/local-hosting.md).

## Скрипты

| Скрипт | Что делает |
|---|---|
| `first-run.ps1` | Первичная настройка: проверяет `dist`, создаёт конфиг, запускает всё, с `-InstallTasks` регистрирует задачи планировщика |
| `start.ps1` | Обычный запуск после перезагрузки: Docker → PostgreSQL → приложение → health-check, печатает адреса |
| `stop.ps1` | Остановка приложения (гасит и супервизор, и java) и ждёт освобождения порта 8080; `-IncludeDb` останавливает ещё и PostgreSQL |
| `backup.ps1` | Дамп PostgreSQL (`pg_dump --clean --if-exists`) в `%USERPROFILE%\receiptbook-backups`, ротация 14 дней; `-IncludeUploads` добавляет архив `uploads` |
| `restore.ps1` | Восстановление из дампа: страховочный дамп текущей базы → подтверждение → стоп приложения → очистка схемы → `psql -f` → запуск приложения |

Вспомогательные файлы:

- `run-lan.cmd` — супервизор: читает конфиг, запускает `java -jar`, пишет лог
  в `logs/app.log`, перезапускает процесс через 5 секунд после падения;
- `selfhosting.env.example.cmd` — образец конфига.

Запускать из PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\first-run.ps1
```

Из `dist\selfhosting\` работает так же, если `dist` собран (`dist` определяется
автоматически: рядом со скриптом или в корне репозитория).

## Первый запуск

```powershell
# 1. Собрать dist с jar и фронтендом
make dist        # или .\gradlew.bat dist

# 2. Первичная настройка
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\first-run.ps1
```

При первом запуске скрипт создаст `%USERPROFILE%\.receiptbook\selfhosting.env.cmd`
и попросит заполнить:

```cmd
set "APP_ADMIN_EMAIL=you@example.com"
set "APP_ADMIN_PASSWORD=длинный-пароль"
```

Пароль: минимум 12 символов и не словарный (`change-me-too` не подойдёт — те же
правила, что и у сервера). После заполнения запустите `first-run.ps1` снова.

Чтобы приложение и бэкап запускались сами после перезагрузки:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\first-run.ps1 -InstallTasks
```

Появятся задачи планировщика:

- `ReceiptBook` — запуск `start.ps1` при входе в Windows;
- `ReceiptBook Backup` — ежедневно в 04:00 `backup.ps1`.

## После перезагрузки

Если задачи установлены — ничего делать не нужно: после входа в Windows
Docker Desktop поднимется сам, за ним PostgreSQL и приложение.

Если нет:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\start.ps1
```

Скрипт напечатает адреса:

```
ReceiptBook запущен.
  На этом ПК: http://localhost:8080
  С телефона: http://192.168.1.102:8080
```

## Остановка и обновление

```powershell
# остановить приложение (PostgreSQL продолжает работать)
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\stop.ps1

# остановить приложение и PostgreSQL
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\stop.ps1 -IncludeDb
```

`stop.ps1` гасит и супервизор `run-lan.cmd`, и сам `java -jar`, поэтому процесс не
перезапустится через 5 секунд. Если приложение уже не запущено — просто сообщает
об этом. `-IncludeDb` делает `docker compose stop postgres`: контейнер и том
сохраняются, `start.ps1` поднимет базу обратно.

Обновление версии:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\stop.ps1
make dist            # или .\gradlew.bat dist — пересобрать jar и dist\selfhosting
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\start.ps1
```

PostgreSQL при обновлении можно не останавливать. Миграции Flyway применятся
автоматически при старте новой версии.

## Бэкап и восстановление

```powershell
# бэкап базы
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\backup.ps1

# бэкап базы + файлов (иконки, скриншоты)
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\backup.ps1 -IncludeUploads

# восстановление из последнего дампа (спросит подтверждение)
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\restore.ps1

# восстановление из конкретного файла без вопросов
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\restore.ps1 -File "$env:USERPROFILE\receiptbook-backups\receiptbook-20261215-040000.sql" -Force
```

`restore.ps1` перед заменой всегда делает страховочный дамп текущей базы
(`pre-restore-<время>.sql`) в тот же каталог. Если восстановление упадёт, базу
можно вернуть из него той же командой `restore.ps1 -File ... -Force`.

## Где что лежит

| Что | Путь |
|---|---|
| Конфигурация (секреты) | `%USERPROFILE%\.receiptbook\selfhosting.env.cmd` |
| Данные PostgreSQL | Docker-том `dist_receiptbook-pg` |
| Иконки и скриншоты | `%USERPROFILE%\.receiptbook\uploads` |
| Лог приложения | `dist\logs\app.log` |
| Бэкапы | `%USERPROFILE%\receiptbook-backups` |

## Чего не делать

- `docker compose -f dist/docker-compose.local-pg.yml down -v` — **удаляет том с базой**;
- не удалять `%USERPROFILE%\.receiptbook` — там конфиг и загруженные файлы;
- не выставлять порт 8080 в интернет: профиль рассчитан на домашнюю сеть.

## Диагностика

```powershell
docker compose -f dist/docker-compose.local-pg.yml ps   # receiptbook-pg: healthy
netstat -ano | findstr :8080                            # 0.0.0.0:8080 LISTENING
curl.exe http://localhost:8080/actuator/health          # {"status":"UP"}
Get-Content dist\logs\app.log -Tail 30
```

Если с телефона не открывается — см. раздел «Если не открывается»
в [`docs/local-hosting.md`](../../docs/local-hosting.md): файрвол, категория сети,
VPN, изоляция клиентов на роутере, Docker Desktop.
