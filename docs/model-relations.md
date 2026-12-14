# Архитектура и модель данных ReceiptBook

Документ описывает текущее состояние backend-кода в `src/main/java/hexletstd/mypet/receiptbook`.
Он отражает реализованные сущности, слои, безопасность и известные долги.

## Слои приложения

```text
HTTP
  │
  ▼
api/controller ──► service ──► repository ──► JPA / БД
  │                  │
  │                  ├── mapper (MapStruct)
  │                  ├── specification (фильтры)
  │                  └── security (BookAccess, CurrentUser)
  │
  ├── dto (запросы/ответы)
  └── handler (глобальные ошибки)
```

- Контроллеры не работают с сущностями напрямую: наружу отдаются только DTO.
- Сервисы принимают `User currentUser` для проверки видимости и прав.
- Репозитории — Spring Data JPA; для книг и рецептов используется `JpaSpecificationExecutor`.
- Мапперы: простые — интерфейсы, сложные (`BookMapper`, `RecipeMapper`) — абстрактные классы.
- `ReferenceMapper` превращает `id` в сущность через `EntityManager.find`.
- `JsonNullableMapper` помогает различать отсутствующее поле и `null` в PATCH.

## Модель данных

### Связи

```text
User 1 ─── 0..* Book        (author)
User 1 ─── 0..* Recipe      (author)
Book 1 ─── 0..* Recipe
Category 1 ─── 0..* Recipe
Book * ─── * Tag            через book_tags
Recipe * ─── * Tag          через recipe_tags
Recipe 1 ─── 0..* Step
Recipe 1 ─── 0..* RecipeIngredient * ─── 1 Ingredient
Book * ─── * User через book_collaborators (collaborators)
Recipe 1 ─── 0..* Proposal * ─── 1 User (proposer)
Book 1 ─── 0..* Book (forked_from, self-reference)
Book 1 ─── 0..* BookReview * ─── 1 User (author)
Recipe 1 ─── 0..* RecipeReview * ─── 1 User (author)
User 1 ─── 0..* BookFavorite * ─── 1 Book
User 1 ─── 0..* RecipeFavorite * ─── 1 Recipe
Proposal 1 ─── 0..* ProposalComment * ─── 1 User (author)
ProposalComment 1 ─── 0..* ProposalComment (reply_to, self-reference)
User 1 ─── 0..* Notification
User 1 ─── 0..* RecipeDraft            (author)
RecipeDraft 1 ─── 0..* RecipeDraftScreenshot
```

### Сущности

#### `User`

- `fullName`, `email` (уникальный), `passwordDigest`, `role`.
- `passwordDigest` может быть `null` у passwordless-аккаунта Google.
- `emailVerified` — подтверждён ли email.
- `blockedAt`, `blockedUntil`, `blockReason`, `blockedById` — модерация; `blockedUntil = null` — бессрочно.
- `role`: `USER` / `ADMIN`.
- Реализует `UserDetails`: `getUsername()` = email, `getPassword()` = `passwordDigest`.
- `createdAt` / `updatedAt` заполняются JPA Auditing.
- Автор книг и рецептов; обратных коллекций нет.

#### `UserIdentity`

- Связь пользователя с внешним провайдером: `user`, `provider`, `subject`.
- `provider` — строка, сейчас `GOOGLE`.
- `subject` — стабильный ID пользователя у провайдера.
- Уникальная пара `(provider, subject)`.
- Позволяет привязать Google к существующему аккаунту по verified email.

#### `Book`

- `title` — обязателен.
- `description` — необязателен.
- `visibility`: `PRIVATE` / `PUBLIC`, по умолчанию `PRIVATE`.
- `author` — обязателен, назначается сервисом из текущего пользователя.
- `recipes` — пустой список, если рецептов нет.
- `tags` — many-to-many через `book_tags`.
- `@Version` — оптимистичная блокировка.
- `iconUrl` — публичный URL иконки (`/api/files/...`) или `null`.
- `forkedFrom`, `forkedFromTitle`, `forkedAt` — атрибуция форка; FK с `ON DELETE SET NULL`.
- `createdById`, `updatedById` — аудит авторства.
- `rating`, `reviewCount` — агрегаты отзывов, пересчитываются сервисом.
- `fontFamily` — идентификатор каталога шрифтов, по умолчанию `DEFAULT`; см. `FontCatalog`.
- Со-авторы — `BookCollaborator` с набором `BookPermission`.

#### `Recipe`

- `title`, `time`, `bookId` — обязательны.
- `description`, `sources`, `portions`, `calories` — необязательны.
- `description` и `steps` необязательны: пользователь может вести шаги в описании.
- `portions` и `calories` — `Integer`, чтобы различать `0` и «не указано».
- `difficulty`, `cuisine` — по умолчанию `UNKNOWN`.
- `category` — nullable; `null` означает «Не указано».
- `tags` и `recipeIngredients` — пустые списки, если их нет.
- `author` — обязателен, назначается сервисом.
- `book` — обязателен (`optional = false`, `nullable = false`).
- `steps` и `recipeIngredients` — каскадное сохранение и `orphanRemoval`.
- `@Version` — оптимистичная блокировка.
- `rating` — средний рейтинг `0..5`; `reviewCount` — число отзывов.
- `fontFamily` — идентификатор каталога шрифтов, по умолчанию `DEFAULT`; см. `FontCatalog`.
- `iconUrl` — публичный URL иконки (`/api/files/...`) или `null`.
- `createdById`, `updatedById` — аудит авторства.

#### `Category`

- Справочник категорий блюд.
- Остаётся сущностью: в roadmap есть админ-CRUD категорий.
- В прототипе доступна только для чтения через `GET /api/categories`.
- `Recipe.category` nullable; `null` отображается как «Не указано».

#### `Tag`, `Ingredient`

- Общие справочники.
- `Tag.title` и `Ingredient.name` уникальны.
- Публичное чтение и создание авторизованными пользователями.
- Теги фильтруются по доступным книгам/рецептам: чужие приватные теги скрываются.

#### `Step`, `RecipeIngredient`

- Не имеют самостоятельных эндпоинтов.
- Вложены в рецепт.
- `Step.stepNumber` назначается сервисом по порядку списка.
- `RecipeIngredient` хранит `amount` и `unit`; пара `(recipe_id, ingredient_id)` уникальна.

#### `BookCollaborator`

- Связь книги и пользователя-со-автора.
- `permissions` — набор `READ` / `WRITE` / `DELETE`.
- `WRITE`/`DELETE` неявно дают `READ`.
- Уникальная пара `(book_id, user_id)`.
- Управлять может только владелец книги или админ.

#### `Proposal`

- Предложение изменений рецепта: `targetRecipe`, `proposer`, `decidedBy`.
- `baseVersion` — версия рецепта на момент создания.
- `payload` — JSON `RecipePatchDTO` в `VARCHAR(100000)`; при отдаче absent-поля не сериализуются, явный `null` означает очистку.
- `status`: `PENDING`, `ACCEPTED`, `REJECTED`, `CONFLICTED`, `WITHDRAWN`.
- `comment`, `createdAt`, `decidedAt`.
- Принятие проверяет `baseVersion` и права `WRITE`.

#### `RefreshToken`

- Одна запись на активную сессию пользователя.
- Хранит только SHA-256 хеш значения токена.
- `expiresAt`, `createdAt`, `revokedAt`, `replacedById`, `@Version`.
- При ротации старый токен отзывается и ссылается на новый через `replacedById`.
- Просроченные и давно отозванные записи удаляются по расписанию.

#### `EmailVerificationToken`

- Одноразовый токен подтверждения email.
- Хранит SHA-256 хеш, `expiresAt`, `usedAt`, `createdAt`.
- При повторной отправке старые неиспользованные токены удаляются.

#### `BookReview`, `RecipeReview`

- Отзыв пользователя на книгу или рецепт.
- `rating` — `Double 0..5` с шагом `0.5`; `0` допустим.
- `text` — необязательный, до 2000 символов.
- Уникальная пара `(book_id, author_id)` / `(recipe_id, author_id)`.
- Автор объекта не может оставить отзыв на свой объект.
- `createdAt`, `updatedAt`.
- После create/update/delete пересчитываются `rating` и `reviewCount` объекта.

#### `BookFavorite`, `RecipeFavorite`

- Избранное пользователя: `user`, `book`/`recipe`, `createdAt`.
- Уникальная пара `(user_id, book_id)` / `(user_id, recipe_id)`.
- `favorite=true` в списках фильтрует по этим таблицам.

#### `ProposalComment`

- Комментарий к предложению: `proposal`, `author`, `text`, `createdAt`.
- `replyTo` — nullable self-reference на комментарий того же предложения.
- При удалении родителя `reply_to_comment_id` становится `null` (`ON DELETE SET NULL`).
- Список плоский; ответ отображается через `replyToAuthorName` и превью текста.

#### `Notification`

- In-app уведомление: `user`, `type`, `payload`, `createdAt`, `readAt`.
- `type`: `PROPOSAL_CREATED`, `PROPOSAL_ACCEPTED`, `PROPOSAL_REJECTED`, `COLLABORATOR_ADDED`, `DRAFT_EXPIRING`.
- `payload` — готовый текст для показа.
- `targetType` / `targetId` — объект для deep-link (`BOOK`, `RECIPE`, `PROPOSAL`, `COMMENT`, `RECIPE_DRAFT`).
- `readAt = null` означает непрочитанное.

#### `RecipeDraft`

- Временный рецепт: `author`, `createdAt`, `updatedAt`, `screenshots`.
- Не входит в книгу и не виден другим пользователям: чужая попытка чтения даёт `404`.
- Срок жизни считается от `createdAt` (`app.drafts.ttl-days`, по умолчанию 31 день); просроченные удаляет планировщик.
- Полей рецепта (`title`, `time`, `ingredients`) намеренно нет: их добавит этап разбора скриншотов.

#### `RecipeDraftScreenshot`

- Скриншот черновика: `draft`, `url`, `sortOrder`, `sizeBytes`, `createdAt`.
- `url` — публичный `/api/files/{uuid}.{ext}`, файл лежит в локальном хранилище.
- `sortOrder` (колонка `sort_order`) — порядок страниц, уникален в пределах черновика.
- `sizeBytes` нужен для квоты пользователя (100 МБ по всем черновикам) и для отображения.

## DTO

Используется единая схема:

- `%Model%DTO` — ответ;
- `%Model%CreateDTO` — создание;
- `%Model%PatchDTO` — частичное обновление через `JsonNullable`;
- `%Model%ParamsDTO` — query-параметры списка;
- `UserAuthDTO` — логин;
- `TokenDTO` — JWT-ответ;
- `PageDTO<T>` — страница.

Основные DTO: `UserDTO`, `BookDTO`, `RecipeDTO`, `CategoryDTO`, `TagDTO`, `IngredientDTO`,
`StepDTO`, `RecipeIngredientDTO`, `ReviewDTO`, `ProposalCommentDTO`, `NotificationDTO`,
`ExportDTO`, `ImportResultDTO`, `PublicConfigDTO` и их Create/Patch-варианты.
`BookDTO`/`RecipeDTO` используют `@JsonInclude(NON_NULL)`: необязательные поля
с `null` не попадают в ответ, пустые коллекции остаются `[]`.
`BookDTO`/`RecipeDTO` также содержат `rating`, `reviewCount` и `favorite`.

## Сервисы

- `UserService` — регистрация, профиль, обновление, проверка self/admin, отзыв сессий при смене credentials.
- `AdminBootstrapService` — создание администратора, если его ещё нет.
- `RefreshTokenService` — выдача, ротация, отзыв и очистка refresh-токенов.
- `GoogleAuthService` — проверка Google ID token, привязка identity и создание passwordless-пользователя.
- `EmailVerificationService` — токены подтверждения email и отправка писем.
- `AdminUserService` — админский список, роли, блокировки и сброс пароля.
- `BookCollaboratorService` — управление со-авторами по email и их правами.
- `ProposalService` — предложения изменений, принятие/отклонение/отзыв, проверка версии.
- `ProposalCommentService` — плоские комментарии и ответы внутри предложения.
- `ReviewService` — отзывы книг и рецептов, агрегаты рейтинга.
- `FavoriteService` — избранные книги и рецепты, флаги `favorite` в списках.
- `NotificationService` — in-app уведомления и события предложений/со-авторов.
- `MailDeliveryService` — основной SMTP + дублирование в Mailpit.
- `ExportImportService` — личный JSON-экспорт/импорт книг, рецептов и избранного.
- `FileStorageService` — локальное хранение иконок и скриншотов, валидация изображений.
- `FontCatalog` — единственное место проверки `fontFamily`: каталог из `app.fonts.allowed`,
  нормализация регистра, `DEFAULT` на неизвестное значение при импорте.
- `FontFamily` — не enum, а строковые константы в `model/FontFamilies`; каталог расширяется
  конфигурацией без правки мапперов.
- `RecipeDraftService` — временные рецепты, скриншоты, срок жизни, уведомления и очистка.
- `RateLimitService` — in-memory лимиты для auth-эндпоинтов.
- `BookService` — CRUD, пагинация, фильтры, видимость, пакетный `recipeCount`, форки, иконки.
- `RecipeService` — CRUD, вложенные шаги/ингредиенты, проверки категории/тегов/ингредиентов, флаги прав.
- `CategoryService` — только чтение.
- `TagService`, `IngredientService` — поиск и создание с проверкой дубликатов.

Все операции записи используют `@Transactional`; классы помечены `@Transactional(readOnly = true)`.

## Безопасность

- JWT RS256, access-токен на 15 минут.
- Refresh-токен — случайная строка на 30 дней, хранится в `HttpOnly` cookie и в БД только как SHA-256 хеш.
- Google ID token проверяется через публичные JWKS Google; проверяются `iss`, `aud`, `exp`, `email_verified`.
- Пароли — BCrypt, политика 8–72 байта UTF-8.
- Роли в claim `roles`, префикс `ROLE_`.
- `SecurityConfig`: stateless, JWT resource server, публичные GET книг/рецептов/справочников,
  регистрация, логин, refresh и logout, Swagger; остальное требует аутентификации.
- `CurrentUser` достаёт пользователя из `SecurityContext` по `user.id`.
- `AdminBootstrapService` + `LocalAdminInitializer` / `WebAdminInitializer`:
  - `local` — дефолтный `admin@admin.com` / `admin`;
  - `web` — обязательные `APP_ADMIN_EMAIL` / `APP_ADMIN_PASSWORD`, иначе старт падает;
  - `test` — bootstrap отключён.
- `OpenApiConfig` добавляет Bearer-схему для Swagger UI.
- `BookAccess`:
  - публичная книга читается всеми;
  - приватная чужая книга отвечает `404`;
  - владелец/админ — все права;
  - со-автор — по набору `READ`/`WRITE`/`DELETE`;
  - `WRITE`/`DELETE` неявно дают `READ`;
  - управление со-авторами — только владелец/админ.
- `BookSpecification`/`RecipeSpecification` включают приватные книги, где пользователь со-автор;
  поиск по нескольким словам работает через `AND`; фильтр `favorite` использует подзапрос.
- `GET /api/books?collaborator=true` оставляет только книги, где пользователь со-автор;
  `BookDTO.collaborator` отдаёт тот же признак, но владельцу и админу всегда `false`.
- `BookDTO`/`RecipeDTO` содержат `canEdit`/`canDelete`; `BookDTO` — `canManageCollaborators`.
- Админ-маршруты `/api/admin/**` проверяют роль по актуальной записи пользователя.
- Блокировка: `UserDetails.isEnabled()` и `CurrentUser` не пропускают заблокированного.
- Аудит: `@CreatedBy`/`@LastModifiedBy` + `AuditorAware<Long>`.
- Email-подтверждение: неподтверждённый пользователь не входит; токены одноразовые.
- По умолчанию подтверждение email выключено во всех профилях; включается `APP_AUTH_EMAIL_VERIFICATION_ENABLED=true`.
- Отзывы: только для публичных книг, автор объекта не оценивает свой объект.
- Уведомления создаются в той же транзакции, что и основное событие.
- Иконки: PNG/JPEG/WebP до 5 МБ, проверка магических байтов.
- Скриншоты черновиков: PNG/JPEG/WebP до 7 МБ и 8192 px, отдельные лимиты от иконок.
- Черновик виден только владельцу: чужой запрос даёт `404`, а не `403`.
- Скриншоты отдаются по публичному `/api/files/{uuid}` — ссылка неугадываемая, без авторизации.
- Просроченные черновики удаляются планировщиком вместе с файлами; фотографии никогда не логируются.
- Основной `iconUrl` — публичный `/api/files/{uuid}`; старые `/api/books/{id}/icon` и `/api/recipes/{id}/icon` сохранены с проверкой доступа.
- Rate limiting: in-memory, `429` + `Retry-After`, без раскрытия существования email.
- Личный экспорт не содержит паролей и хешей.
- Письма: основной SMTP + опциональная копия в Mailpit, `GET /api/config/public`.

## Ошибки

`GlobalExceptionsHandler` возвращает:

- `400` — валидация, некорректный JSON/параметры;
- `401` — неверный логин, нет/просрочен токен, невалидный refresh;
- `403` — нет прав или неверный `currentPassword`;
- `404` — ресурс не найден/скрыт;
- `409` — дубликат, конфликт версий или предложение уже не `PENDING`;
- `500` — непредвиденная ошибка.

## База данных и окружения

- `local` — H2 file в `${user.home}/.receiptbook/db/receiptbook`.
- `test` — H2 in-memory.
- `web` — PostgreSQL через переменные окружения.
- JWT-ключи — `.secrets/`, генерируются `generateJwtKeys`.
- Flyway подключён: отдельные наборы миграций для H2 и PostgreSQL, `ddl-auto: validate`.
- PostgreSQL-миграции проверяются Testcontainers (`postgres:17-alpine`).
- Почта: local — Mailpit (`localhost:1025`), web — SMTP из env; подтверждение email выключено по умолчанию.
- Шрифты: `APP_FONTS_ALLOWED` (по умолчанию весь каталог), `GET /api/config/public` → `fontFamilies`.
- Черновики: `APP_DRAFTS_TTL_DAYS` (31), `APP_DRAFTS_MAX_SCREENSHOTS` (10), `APP_DRAFTS_MAX_DRAFTS` (20),
  `APP_DRAFTS_MAX_FILE_BYTES` (7 МБ), `APP_DRAFTS_MAX_FILE_DIMENSION` (8192), `APP_DRAFTS_MAX_TOTAL_BYTES` (100 МБ),
  `APP_DRAFTS_CLEANUP_CRON` (`0 30 3 * * *`), `APP_DRAFTS_NOTIFY_CRON` (`0 0 9 * * *`).

## Тесты

- `ApiIntegrationTest` — H2, MockMvc: регистрация, логин, JWT, книги, рецепты, видимость, права,
  контракт обязательных/необязательных полей, PATCH-семантика, refresh-токены, админ-независимые проверки.
- `GoogleAuthIntegrationTest` — Google-вход с мок-декодером: создание, привязка, unverified email, passwordless.
- `AuthProvidersDisabledTest` — Google выключен без client id.
- `OptimisticLockingTest` — конфликт `@Version`.
- `PostgresMigrationTest` — PostgreSQL-миграции и `validate` через Testcontainers.
- `Stage3IntegrationTest` — со-авторы, права, предложения, конфликты и форки.
- `BookCollaboratorFilterIntegrationTest` — фильтр `collaborator=true` и признак `collaborator` в DTO.
- `AdminIntegrationTest` — админка, роли, блокировки, категории, logout-all, сброс пароля и аудит.
- `EmailVerificationIntegrationTest` — подтверждение email с мок-отправкой письма.
- `Stage5IntegrationTest` — отзывы, избранное, комментарии, уведомления и multi-word поиск.
- `Stage6IntegrationTest` — иконки и личный экспорт/импорт.
- Stage65IntegrationTest — SPA-fallback, payload, отзывы, ингредиенты, уведомления, шрифты.
- `FontCatalogIntegrationTest` — whitelist шрифтов, `400` на неизвестный id, импорт и публичный конфиг.
- `Stage7IntegrationTest` — черновики со скриншотами: загрузка, порядок, удаление, срок жизни, уведомления, очистка.
- `RecipeDraftLimitsIntegrationTest` — лимиты скриншотов и черновиков.
- `TagPrivacyIntegrationTest` — видимость тегов.
- `MailDeliveryServiceTest` — дублирование и fallback писем.
- `RateLimitIntegrationTest` — лимиты логина, регистрации и повторного письма.
- `ReceiptBookApplicationTests` — проверка контекста в профиле `test`.
- `MigrationParityTest` — одинаковый набор версий миграций для H2 и PostgreSQL.

## Известные долги

- Полнотекстовый поиск не реализован: используется multi-word `LIKE`.
- Rate limiting работает в памяти одного инстанса; для кластера нужен Redis.
- JWT rotation без `kid` и нескольких публичных ключей: замена ключей разлогинивает access-токены.
- Stage 8 (ИИ-разбор скриншотов) не начат: черновик хранит только изображения.
