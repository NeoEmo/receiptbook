# ReceiptBook

Backend для книг рецептов: пользователи создают книги, добавляют рецепты с шагами и ингредиентами, используют общие теги и категории.

## Стек

- Java 25, Gradle 9.9.3
- Spring Boot 4.2.0 (Web MVC, Data JPA, Validation, Security)
- JWT (RS256) + BCrypt
- H2 для локального запуска и тестов, PostgreSQL для веба
- Lombok, MapStruct, Jackson

## Быстрый старт

```bash
# Windows
.\gradlew.bat generateJwtKeys
.\gradlew.bat bootRun

# Linux/macOS
./gradlew generateJwtKeys
./gradlew bootRun
```

`generateJwtKeys` создаёт пару RSA-ключей в `.secrets/`. Каталог добавлен в `.gitignore` и в репозиторий не попадает. `bootRun` и `test` вызывают эту задачу автоматически.

По умолчанию активен профиль `local`:

- API: `http://localhost:8080`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`
- H2 Console: `http://localhost:8080/h2-console`
- JDBC URL: `jdbc:h2:file:<user.home>/.receiptbook/db/receiptbook;AUTO_SERVER=TRUE`

## Фронтенд

Интерфейс живёт в `frontend/`: Vite + React + Redux Toolkit/RTK Query + Tailwind CSS.
План развития — `FRONTPLAN.md`.

```bash
cd frontend
npm install
npm run dev
```

Vite открывает `http://localhost:5173` и проксирует `/api` на `http://localhost:8080`.
Backend при этом должен быть запущен отдельно (`.\gradlew.bat bootRun`).

Сборка: `npm run build` (результат в `frontend/dist/`).
Тесты: `npm test` (Vitest, unit-тесты на слайсы и утилиты).

Сессия: access-токен живёт в памяти вкладки, refresh-cookie ставит backend, поэтому F5
не разлогинивает — при старте фронт обновляет сессию через `POST /api/auth/refresh`.

Регистрация не входит автоматически. Если подтверждение email включено
(`APP_AUTH_EMAIL_VERIFICATION_ENABLED=true`), фронт показывает экран «Проверьте почту»,
а ссылка из письма открывает `/verify-email?token=...`. По умолчанию подтверждение
выключено во всех профилях, и пользователь сразу активен. Письма в Mailpit
(`http://localhost:8025`) видны только при включённом подтверждении. Для Vite dev задайте
`APP_BASE_URL=http://localhost:5173`, иначе ссылка из письма будет вести на `:8080`.

### Поддерживаемые браузеры

Ориентируемся на baseline Tailwind CSS v4 (см. [compatibility](https://tailwindcss.com/docs/compatibility)):

- **Chrome / Edge 111+** (март 2023);
- **Safari 16.4+** (март 2023, macOS и iOS);
- **Firefox 128+** (июль 2024).

Более старые версии не поддерживаются: Tailwind v4 использует `@property`, `color-mix()`,
`oklch()` и cascade layers, без которых часть цветов и тёмная тема отрисуются некорректно.

Что из нативного поведения браузеров мы учли:

- «Глаз» показа пароля в Edge/IE скрыт (`::-ms-reveal`), вместо него своя кнопка,
  которая не пропадает при уходе из поля;
- ключ AutoFill в Safari и иконки менеджеров паролей (1Password, Bitwarden и т.п.)
  убрать нельзя — под них зарезервировано место справа (`pr-11`), правая кнопка занимает 40px;
- автозаполненные поля перекрашиваются под тему, чтобы не оставались светлыми в тёмной теме;
- на экранах уже 640px поля имеют `font-size: 16px`, иначе iOS Safari зумит страницу при фокусе;
- числовые поля рецепта принимают и `0,5`, и `0.5`, спиннеры браузера не показываются.

## Профили

| Профиль | База | Назначение |
|---|---|---|
| `local` (по умолчанию) | H2 file | локальная версия с сохранением данных |
| `local-self-hosting` | PostgreSQL (Docker) | домашний сервер: приложение и база на своём ПК, доступ по WiFi |
| `test` | H2 in-memory | интеграционные тесты |
| `web` | PostgreSQL | серверный запуск |

Для `web` задаются переменные окружения:

```text
JDBC_DATABASE_URL
JDBC_DATABASE_USERNAME
JDBC_DATABASE_PASSWORD
JWT_PRIVATE_KEY_PATH   # например, /app/.secrets/jwt_private_key
JWT_PUBLIC_KEY_PATH    # например, /app/.secrets/jwt_public_key
APP_ADMIN_EMAIL        # обязателен для web
APP_ADMIN_PASSWORD     # обязателен для web
```

Запуск: `.\gradlew.bat bootRun --args="--spring.profiles.active=web"`.

В профиле `web` `APP_ADMIN_EMAIL` и `APP_ADMIN_PASSWORD` обязательны: без них
приложение завершит запуск с понятным сообщением.

Профиль `local-self-hosting` использует тот же обязательный администратор, но
локальный PostgreSQL в Docker и доступ по домашней сети. Полный гайд —
[`docs/local-hosting.md`](docs/local-hosting.md).

## Аутентификация

1. Регистрация:

```bash
curl -X POST http://localhost:8080/api/users \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Иван","email":"ivan@example.com","password":"password123"}'
```

2. Логин:

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ivan@example.com","password":"password123"}'
```

Ответ содержит `token` (access-токен на 15 минут) и заголовок `Set-Cookie`
с refresh-токеном. Дальше access-токен передаём в заголовке:

```text
Authorization: Bearer <token>
```

Refresh-токен живёт 30 дней, хранится в `HttpOnly` cookie `refresh_token`
и недоступен JavaScript. Для браузера все запросы к `/api` должны идти
с `credentials: 'include'`.

3. Обновление сессии:

```bash
curl -X POST http://localhost:8080/api/auth/refresh \
  -b cookies.txt -c cookies.txt
```

4. Выход:

```bash
curl -X POST http://localhost:8080/api/auth/logout \
  -b cookies.txt -c cookies.txt
```

Для `curl` сохраняйте cookie из логина:

```bash
curl -c cookies.txt -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ivan@example.com","password":"password123"}'
```

При смене email или пароля все refresh-токены пользователя отзываются —
после этого нужно войти заново.

### Google-вход

Google-вход включается переменной окружения:

```bash
GOOGLE_CLIENT_ID=<ваш-клиент>.apps.googleusercontent.com
```

В Google Cloud Console у OAuth-клиента должны быть Authorized JavaScript origins:

```text
http://localhost:5173
http://localhost:8080
```

Если переменная не задана:

- `GET /api/auth/providers` не отдаёт `google`;
- кнопка Google на фронте скрыта;
- `POST /api/auth/google` отвечает `503`.

API:

- `GET /api/auth/providers` — публичный конфиг провайдеров;
- `POST /api/auth/google` — обмен Google ID token на наш access JWT + refresh-cookie.

Пользователь без пароля (`hasPassword = false`) может задать пароль через
`PATCH /api/users/me` без `currentPassword`.

### Подтверждение email, SMTP и Mailpit

Если `APP_AUTH_EMAIL_VERIFICATION_ENABLED=true`, при регистрации пользователь получает
письмо со ссылкой `/verify-email?token=...`; до подтверждения вход отвечает `403`.

По умолчанию подтверждение email выключено во всех профилях: пользователь сразу активен.
Включить можно так:

```text
APP_AUTH_EMAIL_VERIFICATION_ENABLED=true
```

Для включения также нужен реальный SMTP; одного флага недостаточно.

Если подтверждение включено, письмо отправляется через основной SMTP из `SPRING_MAIL_*`.
Если включён Mailpit, копия письма дополнительно уходит туда.

```text
SPRING_MAIL_HOST
SPRING_MAIL_PORT
SPRING_MAIL_USERNAME
SPRING_MAIL_PASSWORD
SPRING_MAIL_AUTH
SPRING_MAIL_STARTTLS
SPRING_MAIL_SSL_ENABLE
APP_MAIL_FROM
APP_BASE_URL
```

Mailpit:

```text
APP_MAIL_MAILPIT_ENABLED=true
APP_MAIL_MAILPIT_HOST=mailpit
APP_MAIL_MAILPIT_PORT=1025
APP_MAILPIT_PUBLIC_URL=http://localhost:8025
APP_MAIL_DUPLICATE_TO_MAILPIT=true
APP_MAIL_FALLBACK_TO_MAILPIT=true
```

- SMTP Mailpit: `localhost:1025`
- UI Mailpit: `http://localhost:8025`
- `GET /api/config/public` отдаёт `{ "mailpitUrl": "..." }` только если подтверждение email включено и Mailpit включён.
- Если основной SMTP недоступен, письмо может уйти только в Mailpit — для local это удобно,
  для production `APP_MAIL_FALLBACK_TO_MAILPIT=false`.

Для Яндекса обычно:

```text
SPRING_MAIL_HOST=smtp.yandex.ru
SPRING_MAIL_PORT=465
SPRING_MAIL_AUTH=true
SPRING_MAIL_STARTTLS=false
SPRING_MAIL_SSL_ENABLE=true
```

В `local` первый зарегистрированный пользователь становится администратором;
bootstrap-админ `admin@admin.com` остаётся для тестов.

### Админ-панель

Админ управляет пользователями и категориями:

- список и поиск пользователей;
- смена роли;
- блокировка с причиной и сроком;
- разблокировка;
- сброс пароля с временным паролем;
- CRUD категорий; используемую категорию удалить нельзя (`409`).

Все маршруты — под `/api/admin/**`.

## Администратор

- `local` — при первом запуске создаётся `admin@admin.com` / `admin`.
  Это удобно для разработки, но небезопасно для production.
- `web` — администратор создаётся из `APP_ADMIN_EMAIL` / `APP_ADMIN_PASSWORD`.
  Если переменные не заданы, приложение не стартует.
- `test` — bootstrap администратора отключён.

## Docker (локальный запуск фронта и бэка)

Перед первым запуском сгенерируйте JWT-ключи:

```bash
./gradlew generateJwtKeys
# Windows: .\gradlew.bat generateJwtKeys
```

Затем:

```bash
docker compose up --build
```

- UI и API: `http://localhost:8080`
- Swagger: `http://localhost:8080/swagger-ui.html`
- Health: `http://localhost:8080/actuator/health`
- H2: данные в volume `receiptbook-data` (`/app/data`)
- Иконки: volume `receiptbook-uploads` (`/app/uploads`)
- JWT-ключи: `./.secrets` монтируется в `/app/.secrets:ro`
- Mailpit UI: `http://localhost:8025`

Если заполнить в `.env` реальный `SPRING_MAIL_*` и включить
`APP_AUTH_EMAIL_VERIFICATION_ENABLED=true`, письма будут уходить на настоящую почту
и дублироваться в Mailpit. Без `.env` и без включённого подтверждения письма не отправляются.

В контейнере фронтенд собирается в статику и раздаётся Spring Boot.
Это не Vite dev server с HMR; для разработки фронта используйте `npm run dev`.

## Docker с PostgreSQL (web-профиль)

```bash
cp .env.example .env
# заполните POSTGRES_PASSWORD, APP_ADMIN_EMAIL, APP_ADMIN_PASSWORD
make web-up
```

- приложение: `http://localhost:8080`
- PostgreSQL: внутренний сервис `postgres`
- миграции применяются Flyway при старте
- для локального HTTP оставьте `APP_AUTH_REFRESH_COOKIE_SECURE=false`;
  в production за HTTPS — `true`

С Mailpit:

```bash
make web-up-mailpit
```

Если подтверждение email включено и Mailpit не запущен, регистрация не сможет отправить
письмо: укажите реальный SMTP в `.env` или используйте `make web-up-mailpit` для локального стенда.
Mailpit UI: `http://localhost:8025`.

`docker-compose.web.yml` использует `web`-профиль, PostgreSQL 17 и монтирует
`.secrets` и volume для иконок. Пароли и админские учётные данные задаются
через `.env` и не попадают в образ.

## Бэкапы

### Локальная H2

```bash
make backup-local
make restore-local
```

Скрипты создают архив в `backups/` и восстанавливают его в `~/.receiptbook/db`.
Перед бэкапом и восстановлением остановите приложение, чтобы копия была консистентной.

### PostgreSQL

```bash
make backup-web
make restore-web
```

Используются `pg_dump -Fc` и `pg_restore --clean --if-exists` внутри
`docker-compose.web.yml`. Файлы также складываются в `backups/`.

## Ограничение частоты запросов

Rate limiting включён по умолчанию и работает в памяти одного инстанса.

- логин: 10 попыток / 15 минут с IP;
- логин: 5 неудачных попыток / 15 минут на email;
- регистрация: 5 / час с IP;
- повторное письмо подтверждения: 3 / 15 минут на email, 10 / час с IP.

При превышении возвращается `429` и заголовок `Retry-After`.
Настройки — в `app.rate-limit.*`; для нескольких инстансов позже потребуется Redis.
За доверенным reverse proxy включите `APP_RATE_LIMIT_TRUST_FORWARDED_HEADERS=true`,
чтобы лимиты считались по `X-Forwarded-For`.

## Иконки книг и рецептов

- `POST /api/books/{id}/icon` — `multipart/form-data`, поле `file`.
- `DELETE /api/books/{id}/icon`.
- Аналогично `/api/recipes/{id}/icon`.
- Файл получает случайное имя `UUID + расширение` и отдаётся публично:
  `GET /api/files/{filename}`.
- `iconUrl` в `BookDTO`/`RecipeDTO` указывает на `/api/files/...`.
- Старые `GET /api/books/{id}/icon` и `GET /api/recipes/{id}/icon` сохранены.
- Поддерживаются PNG, JPEG и WebP, до 5 МБ; PNG/JPEG дополнительно проверяются по размерам.
- Файлы хранятся в `APP_STORAGE_DIR` (по умолчанию `~/.receiptbook/uploads`).
- Замена и удаление иконки удаляют старый файл.

## Временные рецепты (черновики)

Личная корзина скриншотов рецепта. ИИ на этом этапе не используется: бэкенд только хранит
изображения, считает срок жизни и напоминает о скором удалении. Разбор скриншотов — Stage 8.

```bash
POST   /api/recipe-drafts
GET    /api/recipe-drafts?page=&size=
GET    /api/recipe-drafts/{id}
POST   /api/recipe-drafts/{id}/screenshots      # multipart, поле file
DELETE /api/recipe-drafts/{id}/screenshots/{screenshotId}
DELETE /api/recipe-drafts/{id}
```

- Черновик принадлежит одному пользователю и не входит в книгу: чужой `id` даёт `404`.
- Скриншоты хранятся в порядке загрузки (`sortOrder` от 1) и отдаются по публичному
  `/api/files/{uuid}`, как иконки.
- `expiresAt` в DTO — момент удаления (`createdAt + ttl-days`); счётчик дней считает фронтенд.
- Просроченные черновики удаляет планировщик вместе с файлами; за 7 дней до удаления
  приходит ежедневное уведомление `DRAFT_EXPIRING` (`targetType = RECIPE_DRAFT`).
- Уведомление не дублируется, пока предыдущее не прочитано.
- Лимиты: 7 МБ и 8192 px на скриншот, 10 скриншотов в черновике, 20 черновиков
  и 100 МБ суммарно на пользователя.

Настройки (все с дефолтами, менять не обязательно):

| Переменная | По умолчанию | Смысл |
|---|---|---|
| `APP_DRAFTS_TTL_DAYS` | `31` | срок жизни черновика |
| `APP_DRAFTS_NOTIFY_DAYS_BEFORE` | `7` | за сколько дней начинать напоминать |
| `APP_DRAFTS_MAX_SCREENSHOTS` | `10` | скриншотов в одном черновике |
| `APP_DRAFTS_MAX_DRAFTS` | `20` | активных черновиков на пользователя |
| `APP_DRAFTS_MAX_FILE_BYTES` | `7340032` | размер одного скриншота |
| `APP_DRAFTS_MAX_FILE_DIMENSION` | `8192` | сторона скриншота в пикселях |
| `APP_DRAFTS_MAX_TOTAL_BYTES` | `104857600` | суммарный объём скриншотов пользователя |
| `APP_DRAFTS_CLEANUP_CRON` | `0 30 3 * * *` | удаление просроченных |
| `APP_DRAFTS_NOTIFY_CRON` | `0 0 9 * * *` | напоминания |

Иконки и скриншоты используют разные лимиты: иконки остаются на 5 МБ и 4096 px.
Загрузка файла больше транспортного лимита Spring (7 МБ) возвращает `400`, а не `500`.

## Личный экспорт и импорт

```bash
GET /api/users/me/export?includeFavorites=false&anonymize=true
GET /api/users/me/export?includeFavorites=true
POST /api/users/me/import
```

- экспорт содержит только книги текущего пользователя и их рецепты;
- `includeFavorites=true` добавляет избранные книги и рецепты;
- `anonymize=true` по умолчанию: без email пользователя и авторов избранного;
- `anonymize=false` добавляет `userEmail` и `authorEmail` для отладки;
- избранное при импорте ищется по названию; отсутствующие объекты пропускаются с warning;
- импорт переиспользует теги, ингредиенты и категории по названию;
- новые категории при импорте создаёт только администратор, остальным — предупреждение;
- дубликаты книг/рецептов по названию пропускаются;
- `createdAt`/`updatedAt` книг и рецептов сохраняются при импорте;
- ответ импорта: `{ booksCreated, recipesCreated, favoritesAdded, skipped, warnings }`;
- пароли и хеши не экспортируются.

## CI

GitHub Actions workflow `.github/workflows/ci.yml` запускается на push/PR в `main`:

- `make ci` — Spotless, backend-тесты, frontend-тесты, сборка;
- `docker build` — проверка образа.

Sonar подключается отдельно.

## Ротация JWT-ключей

1. Сгенерируйте новую пару ключей.
2. Замените файлы в `.secrets/` (или в секретах хостинга).
3. Перезапустите приложение.

Старые access-токены станут невалидными, но refresh-токены останутся рабочими:
фронт получит `401`, обновит access-токен через `/api/auth/refresh`, и новый токен
будет подписан уже новым ключом. Для zero-downtime и нескольких инстансов позже
можно добавить `kid` и хранение предыдущего публичного ключа.

## Переносимый jar

Собрать jar с фронтендом и подготовить папку для переноса:

```bash
make build
make dist
```

`make dist` создаёт `dist/`:

```text
dist/
  receiptbook.jar
  .secrets/
  run.cmd                       локальный запуск (H2, 127.0.0.1)
  run.sh
  docker-compose.local-pg.yml   PostgreSQL для self-hosting
  selfhosting/                  first-run/start/backup/restore + run-lan.cmd + README
```

Локальный self-hosting (PostgreSQL, доступ по сети): `scripts/selfhosting/first-run.ps1`
и [`scripts/selfhosting/README.md`](scripts/selfhosting/README.md), полный гайд —
[`docs/local-hosting.md`](docs/local-hosting.md).

Запуск:

```bat
cd dist
run.cmd
```

```bash
cd dist
./run.sh
```

Требования:

- **Java 25** — jar собран под этот toolchain;
- `.secrets/` должна лежать рядом с jar;
- запускать из папки `dist` (или задать `JWT_PRIVATE_KEY_PATH` / `JWT_PUBLIC_KEY_PATH`);
- по умолчанию приложение доступно только с `127.0.0.1:8080`;
- для доступа по сети добавьте `--server.address=0.0.0.0`;
- H2-база создаётся в `~/.receiptbook/db`;
- иконки сохраняются в `~/.receiptbook/uploads` (можно переопределить `APP_STORAGE_DIR`).

`dist/` добавлен в `.gitignore`.

## Миграции базы данных

- Схема управляется Flyway; Hibernate работает в режиме `ddl-auto: validate`.
- Для H2 (`local`, `test`) миграции лежат в `src/main/resources/db/migration/h2`.
- Для PostgreSQL (`web`) — в `src/main/resources/db/migration/postgresql`.
- При изменении схемы добавляйте файлы с одинаковой версией в оба каталога,
  например `V3__add_field.sql`.
- `V13` — deep-link уведомлений, `V14` — шрифт книг и рецептов.
- Локальная H2-база хранится в `~/.receiptbook/db`. Если схема не совпадает
  с миграциями, удалите каталог и запустите приложение заново.

## Эндпоинты

| Метод | Путь | Доступ |
|---|---|---|
| POST | `/api/users` | все |
| POST | `/api/auth/login` | все |
| GET | `/api/auth/providers` | все |
| GET | `/api/config/public` | все |
| POST | `/api/auth/google` | все |
| POST | `/api/auth/refresh` | все (по refresh-cookie) |
| POST | `/api/auth/logout` | все (по refresh-cookie) |
| POST | `/api/auth/logout-all` | авторизованный |
| POST | `/api/auth/verify-email` | все |
| POST | `/api/auth/resend-verification` | все |
| GET | `/api/users/me` | авторизованный |
| PATCH | `/api/users/me` | авторизованный |
| GET | `/api/users/me/export` | авторизованный |
| POST | `/api/users/me/import` | авторизованный |
| GET | `/api/admin/users` | админ |
| PATCH | `/api/admin/users/{id}/role` | админ |
| POST | `/api/admin/users/{id}/block` | админ |
| POST | `/api/admin/users/{id}/unblock` | админ |
| POST | `/api/admin/users/{id}/reset-password` | админ |
| POST | `/api/admin/categories` | админ |
| PATCH | `/api/admin/categories/{id}` | админ |
| DELETE | `/api/admin/categories/{id}` | админ |
| GET | `/api/categories` | все |
| GET | `/api/tags?q=&limit=` | все |
| GET | `/api/tags/{id}` | все |
| POST | `/api/tags` | авторизованный |
| GET | `/api/ingredients?q=&limit=` | все |
| GET | `/api/ingredients/{id}` | все |
| POST | `/api/ingredients` | авторизованный |
| GET | `/api/books?page=&size=&sort=&q=&authorId=&tagId=&favorite=&collaborator=` | все с учётом видимости |
| GET | `/api/books/{id}` | все с учётом видимости |
| POST | `/api/books` | авторизованный |
| PATCH | `/api/books/{id}` | владелец, админ или `WRITE`-со-автор |
| DELETE | `/api/books/{id}` | владелец, админ или `DELETE`-со-автор |
| GET | `/api/books/{id}/collaborators` | владелец или админ |
| POST | `/api/books/{id}/collaborators` | владелец или админ |
| PATCH | `/api/books/{id}/collaborators/{collaboratorId}` | владелец или админ |
| DELETE | `/api/books/{id}/collaborators/{collaboratorId}` | владелец или админ |
| POST | `/api/books/{id}/fork` | авторизованный, публичная книга |
| POST/DELETE | `/api/books/{id}/favorite` | авторизованный с доступом к книге |
| POST/DELETE | `/api/books/{id}/icon` | владелец, админ или `WRITE`-со-автор |
| GET | `/api/books/{id}/icon` | все с учётом видимости |
| GET | `/api/books/{id}/reviews?page=&size=` | все, публичная книга |
| GET | `/api/books/{id}/reviews/mine` | авторизованный |
| POST | `/api/books/{id}/reviews` | авторизованный, не автор книги |
| PATCH/DELETE | `/api/book-reviews/{id}` | автор отзыва или админ |
| GET | `/api/recipes?page=&size=&sort=&q=&bookId=&categoryId=&tagId=&difficulty=&cuisine=&authorId=&favorite=` | все с учётом видимости |
| GET | `/api/recipes/{id}` | все с учётом видимости |
| POST | `/api/recipes` | авторизованный + доступ к книге |
| PATCH | `/api/recipes/{id}` | владелец, админ или `WRITE`-со-автор |
| DELETE | `/api/recipes/{id}` | владелец, админ или `DELETE`-со-автор |
| POST/DELETE | `/api/recipes/{id}/favorite` | авторизованный с доступом к книге |
| POST/DELETE | `/api/recipes/{id}/icon` | владелец, админ или `WRITE`-со-автор |
| GET | `/api/recipes/{id}/icon` | все с учётом видимости |
| GET | `/api/recipes/{id}/reviews?page=&size=` | все, публичная книга |
| GET | `/api/recipes/{id}/reviews/mine` | авторизованный |
| POST | `/api/recipes/{id}/reviews` | авторизованный, не автор рецепта |
| PATCH/DELETE | `/api/recipe-reviews/{id}` | автор отзыва или админ |
| POST | `/api/recipes/{id}/proposals` | авторизованный, публичная книга |
| GET | `/api/recipes/{id}/proposals` | владелец/`WRITE` или автор предложений |
| GET | `/api/proposals/{id}` | владелец/`WRITE` или автор предложения |
| POST | `/api/proposals/{id}/accept` | владелец/`WRITE` |
| POST | `/api/proposals/{id}/reject` | владелец/`WRITE` |
| POST | `/api/proposals/{id}/withdraw` | автор предложения |
| GET/POST | `/api/proposals/{id}/comments` | участники предложения |
| DELETE | `/api/comments/{id}` | автор комментария или админ |
| GET | `/api/notifications?page=&size=` | авторизованный |
| GET | `/api/notifications/unread-count` | авторизованный |
| POST | `/api/notifications/{id}/read` | авторизованный |
| POST | `/api/notifications/read-all` | авторизованный |
| POST | `/api/recipe-drafts` | авторизованный |
| GET | `/api/recipe-drafts?page=&size=` | авторизованный, только свои |
| GET | `/api/recipe-drafts/{id}` | владелец черновика |
| POST | `/api/recipe-drafts/{id}/screenshots` | владелец черновика |
| DELETE | `/api/recipe-drafts/{id}/screenshots/{screenshotId}` | владелец черновика |
| DELETE | `/api/recipe-drafts/{id}` | владелец черновика |
| GET | `/api/files/{filename}` | все |

Списки возвращаются в `PageDTO`: `items`, `page`, `size`, `total`, `totalPages`.

## Коллаборация

- Владелец/админ добавляет со-автора по email с правами `READ`, `WRITE`, `DELETE`.
- `WRITE`/`DELETE` неявно дают `READ`.
- Права на рецепты наследуются от книги.
- `GET /api/books?collaborator=true` возвращает только книги, где пользователь со-автор;
  `BookDTO.collaborator` показывает этот признак для бейджа.
- Предложения принимаются только для публичных книг; владелец применяет их через
  `accept`, при устаревшей версии — `409` и статус `CONFLICTED`.
- Форк создаёт независимую приватную книгу текущего пользователя с атрибуцией
  `forkedFromId` / `forkedFromTitle`.

## Отзывы, избранное и уведомления

- Отзывы есть у книг и рецептов: оценка `Double 0..5` с шагом `0.5`, `0` допустим.
- Один отзыв на пользователя и объект; автор не оценивает свой объект.
- `GET /api/books/{id}/reviews/mine` и `GET /api/recipes/{id}/reviews/mine` — свой отзыв или `404`.
- `BookDTO`/`RecipeDTO` содержат `rating`, `reviewCount`, `favorite`, `iconUrl`, `fontFamily`.
- Избранное: книги и рецепты, фильтр `?favorite=true`.
- Иконки: публичный `/api/files/{uuid}` и старые `/api/books/{id}/icon`, `/api/recipes/{id}/icon`.
- Комментарии к предложениям плоские, с ответом через `replyToCommentId`.
- In-app уведомления: новое предложение, решение по предложению, добавление со-автора.
- `NotificationDTO` содержит `targetType` и `targetId` для deep-link.
- `ProposalDTO.payload` отдаёт только изменённые поля; явный `null` означает очистку.
- Поиск по `q` требует все слова из запроса.

## Теги и приватность

- `GET /api/tags` и `GET /api/tags/{id}` учитывают доступ пользователя.
- Гость видит теги публичных книг и теги без использований.
- Владелец и со-автор видят теги своих приватных книг.
- Админ видит все теги.
- Тег только из чужой приватной книги — `404`.

## Шрифты

- `fontFamily` — строковый идентификатор шрифта, по умолчанию `DEFAULT`.
- Каталог: `DEFAULT`, `INTER`, `MANROPE`, `GOLOS_TEXT`, `LITERATA`, `LORA`, `PT_SERIF`,
  `SOURCE_SERIF_4`, `JETBRAINS_MONO`, `CAVEAT`, `NEUCHA`.
- Есть в `BookDTO`/`RecipeDTO`, create и patch DTO; сохраняется в БД, переносится
  при экспорте/импорте и форке.
- Неизвестный идентификатор → `400` с `fieldErrors.fontFamily`; регистр не важен.
- `GET /api/config/public` отдаёт `fontFamilies` — этот список и есть контракт.
- Whitelist настраивается: `APP_FONTS_ALLOWED=INTER,LORA,PT_SERIF` (по умолчанию весь каталог).
- Импорт с неизвестным шрифтом не падает: ставится `DEFAULT`, в `warnings` добавляется строка.
- Миграция `V16` перевела старые `SERIF`/`MONO` в `LITERATA`/`JETBRAINS_MONO`.

## SPA-маршруты

Прямые заходы и F5 работают для:

`/verify-email`, `/favorites`, `/notifications`, `/settings`, `/proposals/**`,
`/recipe-drafts/**`, `/admin/**`.

## Swagger

Swagger UI: `http://localhost:8080/swagger-ui.html`.

В UI нажмите `Authorize` и передайте JWT из `POST /api/auth/login` в формате:

```text
Bearer <token>
```

OpenAPI JSON: `http://localhost:8080/v3/api-docs`.

## Видимость и права

- `PRIVATE` — книга видна автору, администратору и со-авторам с любым правом.
- `PUBLIC` — книга доступна всем для чтения.
- Редактировать книгу/рецепт может автор, администратор или со-автор с `WRITE`.
- Удалять — автор, администратор или со-автор с `DELETE`.
- Управлять со-авторами — только автор или администратор.
- Чужая приватная книга отвечает `404`, чтобы не раскрывать её существование.
- Запись в публичную чужую книгу без прав отвечает `403`.

## Секреты

В репозиторий не попадают:

- `.env` — реальные пароли базы и администратора;
- `.secrets/` — приватный и публичный JWT-ключи (генерируются `generateJwtKeys`);
- `dist/.secrets/` — те же ключи в переносимой сборке;
- `selfhosting.env.cmd` — локальные переменные домашнего стенда
  (`%USERPROFILE%\.receiptbook\selfhosting.env.cmd`).

Всё это перечислено в `.gitignore` и `.dockerignore`, поэтому не попадает ни в git,
ни в контекст `docker build`.

`.env.example` содержит только placeholders: `POSTGRES_PASSWORD` и `APP_ADMIN_PASSWORD`
намеренно пустые, чтобы запуск без настройки падал с понятным сообщением, а не работал
с предсказуемыми паролями. Пароль администратора проверяется на длину (≥12) и словарность.

Google OAuth: `GOOGLE_CLIENT_ID` — не секрет, он публичен и уходит в браузер;
`GOOGLE_CLIENT_SECRET` проекту не нужен и нигде не хранится.

## Популярные ошибки

### `web` не стартует: не заданы `APP_ADMIN_EMAIL` / `APP_ADMIN_PASSWORD`

Симптом:

```text
IllegalStateException: Для профилей web и local-self-hosting обязательны APP_ADMIN_EMAIL и APP_ADMIN_PASSWORD.
```

Причина: профили `web` и `local-self-hosting` требуют явных учётных данных администратора.
В `local` есть дефолтный `admin@admin.com` / `admin`, в остальных дефолта нет —
это защита от появления стандартной админки в интернете или домашней сети.

Решение:

```bash
APP_ADMIN_EMAIL=admin@example.com
APP_ADMIN_PASSWORD=<strong-password>
.\gradlew.bat bootRun --args="--spring.profiles.active=web"
```

Пароль должен быть не короче 12 символов и не из словаря: значения вида `change-me-too`
приложение отклоняет с сообщением `APP_ADMIN_PASSWORD слишком простой`.

### `web` не стартует: не заданы JWT-ключи

Проверьте `JWT_PRIVATE_KEY_PATH` и `JWT_PUBLIC_KEY_PATH` — файлы должны существовать
и быть доступны процессу приложения. Для локального запуска ключи создаёт
`generateJwtKeys` в `.secrets/`.

## Тесты

```bash
# Интеграционный тест API на H2 (без Docker)
.\gradlew.bat test --tests "hexletstd.mypet.receiptbook.api.ApiIntegrationTest"

# Все тесты на H2 (без Docker)
.\gradlew.bat test

# Stage 6.5: SPA, письма, отзывы, уведомления, шрифты, теги
.\gradlew.bat test --tests "hexletstd.mypet.receiptbook.api.Stage65IntegrationTest" `
  --tests "hexletstd.mypet.receiptbook.api.TagPrivacyIntegrationTest" `
  --tests "hexletstd.mypet.receiptbook.service.MailDeliveryServiceTest"

# Stage 7: черновики со скриншотами, срок жизни, уведомления, лимиты
.\gradlew.bat test --tests "hexletstd.mypet.receiptbook.api.Stage7IntegrationTest" `
  --tests "hexletstd.mypet.receiptbook.api.RecipeDraftLimitsIntegrationTest"
```

## Roadmap

- v1 закрыт; дальше v2 (подробно — раздел 9 в `PLAN.md`):
- V2-1: кухня, сложность, единицы измерения и шрифты — из enum'ов в справочники-сущности;
- V2-2: расширение админки на эти справочники, модерация книг и рецептов;
- Stage 8: ИИ-разбор скриншотов временного рецепта (черновик с подтверждением пользователем);
- rate limiting на Redis при нескольких инстансах;
- multi-key JWT rotation;
- полнотекстовый поиск.
