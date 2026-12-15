# Локальный self-hosting на PostgreSQL

Приложение и база живут на домашнем компьютере, а открываются с телефона по WiFi:
`http://192.168.1.50:8080`. Никакого облака, домена и ежемесячных платежей.

Профиль `local-self-hosting` отличается от `local` тем, что использует PostgreSQL,
не поднимает H2-консоль и требует явных учётных данных администратора.

Готовые скрипты запуска, бэкапа и восстановления — в [`scripts/selfhosting/`](../scripts/selfhosting/README.md).
Здесь — как всё устроено и что делать, если что-то не работает.

## Что нужно

- JDK 25 в `PATH` (`java -version`).
- Docker Desktop (для PostgreSQL).
- ~2 ГБ свободной памяти: приложение `-Xmx512m` + контейнер базы.
- 2–3 ГБ диска.

## 1. Собрать переносимую папку

```bash
make dist
```

В `dist/` появится:

```text
dist/
  receiptbook.jar               приложение с фронтендом внутри
  run.cmd                       локальный запуск на H2, только этот ПК
  run.sh
  docker-compose.local-pg.yml   база
  .secrets/                     JWT-ключи
  selfhosting/
    first-run.ps1               первичная настройка и запуск
    start.ps1                   обычный запуск после перезагрузки
    backup.ps1                  дамп PostgreSQL
    restore.ps1                 восстановление из дампа
    run-lan.cmd                 супервизор процесса (env + лог + перезапуск)
    selfhosting.env.example.cmd образец переменных
    README.md
```

## 2. Первичная настройка

```powershell
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\first-run.ps1
```

При первом запуске скрипт создаст файл конфигурации
`%USERPROFILE%\.receiptbook\selfhosting.env.cmd` и попросит заполнить:

```cmd
set "APP_ADMIN_EMAIL=you@example.com"
set "APP_ADMIN_PASSWORD=длинный-пароль"
```

`APP_ADMIN_EMAIL` / `APP_ADMIN_PASSWORD` — обязательные: без них приложение не
стартует. Это сделано специально, чтобы на домашнем стенде не оказалось `admin/admin`.
Администратор создаётся один раз при первом запуске.

Пароль должен быть не короче 12 символов и не словарным: `change-me-too` или
`password123456` приложение отклонит с понятным сообщением.

Пароль базы (`POSTGRES_PASSWORD` и `APP_DB_PASSWORD`) по умолчанию `receiptbook`.
Важно: если том базы уже создан, смена этой переменной не изменит пароль в PostgreSQL —
нужно либо пересоздать том, либо выполнить `ALTER USER` в базе.

`selfhosting.env.cmd` не коммитится: он в `.gitignore`, лежит в `%USERPROFILE%\.receiptbook`
и переживает пересборку `dist`.

После заполнения `first-run.ps1` поднимает PostgreSQL, запускает приложение и печатает адреса.

## 3. Обычный запуск

```powershell
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\start.ps1
```

Скрипт идемпотентен: поднимает Docker Desktop, если он не запущен, поднимает
контейнер PostgreSQL и ждёт `healthy`, запускает приложение (если оно ещё не
отвечает), ждёт `/actuator/health` и печатает адреса.

Порт `5433` проброшен только на `127.0.0.1` — из сети база не видна.
Хост-порт 5433, а не 5432, чтобы не конфликтовать с локальными установками PostgreSQL.

Если раньше поднимался локальный compose (`docker-compose.yml`, H2), его контейнер
занимает порт 8080 — остановить: `docker compose down`.

Сам процесс запускает `run-lan.cmd`: читает `selfhosting.env.cmd`, запускает jar на
`0.0.0.0:8080` с профилем `local-self-hosting`, пишет лог в `logs/app.log` и
перезапускает процесс через 5 секунд, если тот упал.

Flyway при первом старте сам создаст схему из `db/migration/postgresql`.

### Остановка и обновление

```powershell
# остановить приложение (база продолжает работать)
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\stop.ps1

# остановить приложение и PostgreSQL
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\stop.ps1 -IncludeDb
```

`stop.ps1` гасит супервизор `run-lan.cmd` и `java -jar receiptbook.jar` и ждёт,
пока освободится порт 8080. `-IncludeDb` делает `docker compose stop postgres`:
контейнер и том сохраняются, следующий `start.ps1` поднимет базу обратно.

Обновление версии:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\stop.ps1
make dist            # или .\gradlew.bat dist
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\start.ps1
```

PostgreSQL при обновлении можно не останавливать: новые миграции Flyway применятся
при старте. Если `dist` пересобран на Windows, `run.cmd`/`run.sh` получат права
заново — это делает Gradle.

## 4. Открыть с телефона

`start.ps1` печатает LAN-адрес. Если нужен вручную — `ipconfig`, `IPv4-адрес`
активного адаптера, например `192.168.1.50`. На телефоне: `http://192.168.1.50:8080`.
Телефон и ПК — в одной сети WiFi.

> Запрос с самого ПК по его же адресу ничего не проверяет: трафик идёт мимо файрвола.
> Реальная проверка — только с другого устройства.

### Если не открывается

**1. Слушает ли приложение сеть, а не только loopback**

```cmd
netstat -ano | findstr :8080
```

Нужно `0.0.0.0:8080` или `[::]:8080`. Если там `127.0.0.1:8080` — приложение
запущено без `--server.address=0.0.0.0` (например, через `run.cmd`, а не `start.ps1`).

**2. Файрвол и категория сети**

```powershell
Get-NetFirewallProfile | Select-Object Name, Enabled
Get-NetConnectionProfile | Select-Object Name, NetworkCategory
```

Разрешить порт во всех профилях — правило только для `Private` не сработает, если
Windows считает сеть публичной:

```powershell
New-NetFirewallRule -DisplayName "ReceiptBook" -Direction Inbound `
    -Protocol TCP -LocalPort 8080 -Action Allow -Profile Any
```

Проверить, что правило есть:

```powershell
Get-NetFirewallRule -DisplayName "ReceiptBook"
```

Если сеть помечена как `Public`, а правило хочется держать только для домашней,
сменить категорию (имя адаптера — из `Get-NetConnectionProfile`):

```powershell
Set-NetConnectionProfile -InterfaceAlias "Ethernet" -NetworkCategory Private
```

**3. VPN**

Клиент VPN с kill-switch или «блокировкой локальной сети» режет доступ к ПК из
локальной сети, даже когда файрвол выключен. Проверить: выключить VPN и повторить.
`start.ps1` выбирает LAN-адрес по физическому адаптеру, VPN-туннели пропускает.

**4. Изоляция клиентов на роутере**

«AP isolation» / «изоляция клиентов» не даёт устройствам в WiFi видеть друг друга —
никакие правила на ПК это не обойдут. Отключить в настройках роутера.

**5. Docker Desktop (если приложение в контейнере)**

После перезагрузки проброс портов иногда не поднимается: `docker ps` показывает
`0.0.0.0:8080->8080/tcp`, а `netstat` на хосте пуст и соединения висят в таймауте.
Лечится перезапуском WSL и Docker Desktop:

```powershell
wsl --shutdown
```

## 5. Автозапуск и бэкапы

```powershell
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\first-run.ps1 -InstallTasks
```

Регистрирует две задачи планировщика:

- `ReceiptBook` — запуск `start.ps1` при входе пользователя (Docker, база, приложение);
- `ReceiptBook Backup` — ежедневно в 04:00 `backup.ps1` (`pg_dump` в
  `%USERPROFILE%\receiptbook-backups`, хранение 14 дней).

Бэкап и восстановление вручную:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\backup.ps1
powershell -ExecutionPolicy Bypass -File scripts\selfhosting\restore.ps1
```

`restore.ps1` перед заменой делает страховочный дамп текущей базы и спрашивает
подтверждение (`-Force` — без вопроса).

Не забыть в настройках питания: «не засыпать при подключении к сети», иначе сервер
будет «падать» вместе с ноутбуком.

## 6. DBeaver

Туннели не нужны, база локальная:

| Поле | Значение |
|---|---|
| Хост | `localhost` |
| Порт | `5433` |
| База данных | `receiptbook` |
| Пользователь | `receiptbook` |
| Пароль | из `selfhosting.env.cmd` (`APP_DB_PASSWORD`) |

Важно: в поле «База данных» нужно указать именно `receiptbook`. Если оставить
значение по умолчанию `postgres`, таблиц не будет — схема лежит в базе `receiptbook`.
Проверить, где вы находитесь: `SELECT current_database();`, переключиться: `\c receiptbook`.

## 7. Доступ извне (по желанию)

Если хочется открывать рецепты не только из дома — Tailscale, без проброса портов:

1. Установить Tailscale на ПК и телефон, войти в один аккаунт.
2. На телефоне открыть `http://<tailscale-ip-пк>:8080`.

Ничего наружу не публикуется, сертификаты не нужны.

## Ограничения

- ПК должен быть включён: это домашний сервер, а не облако.
- Профиль не рассчитан на публичный интернет: нет H2-консоли, но и TLS нет.
  Для выхода наружу — либо Tailscale, либо переезд на сервер.
- Пароль базы меняется только на чистом томе.
- `docker compose ... down -v` удаляет том с базой. Не запускать.

## Переезд на сервер

Профиль — уменьшенная копия прода, поэтому переезд сводится к переносу данных:

```bash
docker compose -f dist/docker-compose.local-pg.yml exec -T postgres \
    pg_dump -U receiptbook -d receiptbook > backup.sql
```

На сервере: поднять `docker-compose.web.yml`, залить дамп через `pg_restore`,
собрать образ, выставить `APP_DB_*`, `APP_ADMIN_*` и `SPRING_PROFILES_ACTIVE=web`.
Схема уже та же — это те же Flyway-миграции `postgresql/`.
