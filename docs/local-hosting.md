# Локальный self-hosting на PostgreSQL

Приложение и база живут на домашнем компьютере, а открываются с телефона по WiFi:
`http://192.168.1.50:8080`. Никакого облака, домена и ежемесячных платежей.

Профиль `local-self-hosting` отличается от `local` тем, что использует PostgreSQL,
не поднимает H2-консоль и требует явных учётных данных администратора.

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
  run-lan.cmd                   self-hosting: PostgreSQL, доступ по сети
  selfhosting.env.example.cmd   образец переменных
  docker-compose.local-pg.yml   база
  .secrets/                     JWT-ключи
```

## 2. Заполнить переменные

```cmd
cd dist
copy selfhosting.env.example.cmd selfhosting.env.cmd
notepad selfhosting.env.cmd
```

Обязательно поменяйте:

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

`selfhosting.env.cmd` не коммитится: он в `.gitignore`.

## 3. Поднять базу

```bash
docker compose -f dist/docker-compose.local-pg.yml up -d
docker compose -f dist/docker-compose.local-pg.yml ps
```

Порт `5433` проброшен только на `127.0.0.1` — из сети база не видна.

Хост-порт 5433, а не 5432, чтобы не конфликтовать с локальными установками PostgreSQL.

## 4. Запустить приложение

Сначала освободить порт 8080: если раньше поднимался локальный compose
(`docker-compose.yml`), его контейнер уже сидит на этом порту.

```bash
docker compose down
```

Затем:

```cmd
cd dist
run-lan.cmd
```

Скрипт читает `selfhosting.env.cmd`, запускает jar на `0.0.0.0:8080` с профилем
`local-self-hosting`, пишет лог в `logs/app.log` и перезапускает процесс через 5 секунд,
если тот упал. Остановить — `Ctrl+C`.

Проверка, что порт занят приложением:

```cmd
netstat -ano | findstr :8080
```

В выводе нужна строка с `0.0.0.0:8080` и статусом `LISTENING`.

Проверка HTTP:

```bash
curl http://localhost:8080/actuator/health
```

Flyway при первом старте сам создаст схему из `db/migration/postgresql`.

## 5. Открыть с телефона

Узнать адрес ПК:

```cmd
ipconfig
```

Нужен `IPv4-адрес` активного адаптера, например `192.168.1.50`. На телефоне:
`http://192.168.1.50:8080`. Телефон и ПК — в одной сети WiFi.

> Запрос с самого ПК по его же адресу ничего не проверяет: трафик идёт мимо файрвола.
> Реальная проверка — только с другого устройства.

### Если не открывается

**1. Слушает ли приложение сеть, а не только loopback**

```cmd
netstat -ano | findstr :8080
```

Нужно `0.0.0.0:8080` или `[::]:8080`. Если там `127.0.0.1:8080` — приложение
запущено без `--server.address=0.0.0.0` (например, через `run.cmd`, а не `run-lan.cmd`).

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

## 6. Автозапуск и бэкапы

```powershell
powershell -ExecutionPolicy Bypass -File scripts\install-local-task.ps1 -DistDir .\dist
```

Скрипт создаёт две задачи планировщика:

- `ReceiptBook` — запуск `run-lan.cmd` при входе пользователя;
- `ReceiptBook Backup` — ежедневно в 04:00 `pg_dump` + архив uploads в
  `%USERPROFILE%\receiptbook-backups`, хранение 14 дней.

Ручной бэкап:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\backup-local-task.ps1 -DistDir .\dist
```

Не забыть в настройках питания: «не засыпать при подключении к сети», иначе сервер
будет «падать» вместе с ноутбуком.

## 7. DBeaver

Туннели не нужны, база локальная:

| Поле | Значение |
|---|---|
| Хост | `localhost` |
| Порт | `5433` |
| База | `receiptbook` |
| Пользователь | `receiptbook` |
| Пароль | из `selfhosting.env.cmd` |

## 8. Доступ извне (по желанию)

Если хочется открывать рецепты не только из дома — Tailscale, без проброса портов:

1. Установить Tailscale на ПК и телефон, войти в один аккаунт.
2. На телефоне открыть `http://<tailscale-ip-пк>:8080`.

Ничего наружу не публикуется, сертификаты не нужны.

## Ограничения

- ПК должен быть включён: это домашний сервер, а не облако.
- Профиль не рассчитан на публичный интернет: нет H2-консоли, но и TLS нет.
  Для выхода наружу — либо Tailscale, либо переезд на сервер.
- Пароль базы меняется только на чистом томе.

## Переезд на сервер

Профиль — уменьшенная копия прода, поэтому переезд сводится к переносу данных:

```bash
docker compose -f dist/docker-compose.local-pg.yml exec -T postgres \
    pg_dump -U receiptbook -d receiptbook > backup.sql
```

На сервере: поднять `docker-compose.web.yml`, залить дамп через `pg_restore`,
собрать образ, выставить `APP_DB_*`, `APP_ADMIN_*` и `SPRING_PROFILES_ACTIVE=web`.
Схема уже та же — это те же Flyway-миграции `postgresql/`.
