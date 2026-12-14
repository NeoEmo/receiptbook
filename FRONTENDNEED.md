# Требования бэкенда к фронтенду

Документ фиксирует контракт API и правила интеграции, которые бэкенд ожидает от фронтенда.
Связанные документы: `PLAN.md` (backend), `FRONTPLAN.md` (frontend), `BACKENDNEED.md` (потребности фронта к API).

## 2026-12-11 — Базовый контракт API

- Этап фронта: 1–3
- Что нужно от фронта: соблюдать контракт запросов/ответов и обрабатывать ошибки ниже.
- Почему без этого нельзя / что ломается: фронт и бэкенд разойдутся по пагинации, PATCH-семантике,
  видимости и кодам ошибок.
- Статус: действует

### Базовый URL и авторизация

- Все запросы — через `/api` (Vite proxy уже настроен).
- Access-токен JWT передаётся в заголовке:
  ```text
  Authorization: Bearer <token>
  ```
- Access-токен живёт **15 минут** и хранится только в памяти Redux.
- Refresh-токен живёт **30 дней** и хранится в `HttpOnly` cookie `refresh_token`
  с `SameSite=Strict` и `Path=/api/auth`. JavaScript его не читает.
- Все запросы к API должны идти с `credentials: 'include'`, чтобы браузер отправлял cookie.
- `GET /api/users/me` возвращает `id`, `fullName`, `email`, `role`. По `id`/`role` фронт решает,
  показывать ли кнопки редактирования/удаления.

### Пагинация и сортировка

- `page` — с 1, `size` — до 100.
- Ответ списка — `PageDTO`: `items`, `page`, `size`, `total`, `totalPages`.
- `sort` — только из белого списка:
  - книги: `title`, `createdAt`, `updatedAt`, `rating`;
  - рецепты: `title`, `createdAt`, `updatedAt`, `time`, `calories`, `rating`.
- Невалидный `sort`/`page`/`size`/`id` даёт `400`, а не `500`.

### PATCH

- Отправлять только изменённые поля.
- Отсутствующее поле не меняется.
- `null` — явная очистка (если поле nullable).
- Коллекции (`tagIds`, `steps`, `ingredients`) при передаче заменяются целиком.
- `version` в PATCH не передаётся; конфликт конкурентного изменения приходит как 409.
- `PATCH /api/recipes/{id}` с `ingredients` обновляет существующие строки на месте.
  Двухшаговое сохранение (очистка → полный список) больше не нужно.

### DTO и пустые значения

- `BookDTO`:
  - `recipeCount`, а не вложенные рецепты;
  - `tags` — `[]`, если тегов нет;
  - `description` может отсутствовать в JSON;
  - `canEdit`, `canDelete`, `canManageCollaborators` — права текущего пользователя;
  - `collaborator` — `true`, если текущий пользователь со-автор этой книги.
    У владельца и админа всегда `false`: это признак со-авторства, а не доступа.
    Годится для бейджа «Со-автор» в каталоге;
  - `forkedFromId`, `forkedFromTitle` — только для форков;
  - `rating` — средний рейтинг `Double 0..5`, `reviewCount` — число отзывов;
  - `favorite` — книга в избранном у текущего пользователя;
  - `iconUrl` — публичный URL иконки или отсутствует;
  - `fontFamily` — идентификатор из `GET /api/config/public` → `fontFamilies`, по умолчанию `DEFAULT`.
- `RecipeDTO`:
  - `description`, `sources`, `portions`, `calories`, `category` могут отсутствовать;
  - `difficulty`/`cuisine` — `UNKNOWN`, если не указаны;
  - `tags`, `steps`, `ingredients` — `[]`, если пусто;
  - `canEdit`, `canDelete` наследуются от книги;
  - `rating` — средний рейтинг `Double 0..5`, `reviewCount` — число отзывов;
  - `favorite` — рецепт в избранном у текущего пользователя;
  - `iconUrl` — публичный URL иконки или отсутствует;
  - `fontFamily` — идентификатор из `GET /api/config/public` → `fontFamilies`, по умолчанию `DEFAULT`.
- `UserDTO` содержит `hasPassword`: `false` для passwordless-аккаунта Google.

### Ошибки

Единый формат:

```json
{ "message": "...", "details": ["..."] }
```

- `400` — валидация/невалидные параметры (`page`, `size`, `sort`, `id`);
- `401` — нет/просрочен токен → сброс сессии и редирект на `/login`;
- `403` — нет прав или неверный `currentPassword`;
- `404` — не найдено/скрыто (приватная чужая книга, несуществующий тег);
- `409` — дубликат email/тега/ингредиента или конфликт версий;
- `429` — превышен лимит запросов, смотри `Retry-After`;
- `500` — непредвиденная ошибка.

Для ошибок полей `400` дополнительно содержит `fieldErrors`:

```json
{
  "message": "Invalid request data",
  "details": [
    "portions: Порции — целое число от 1",
    "ingredients[0].amount: Ingredient amount must be positive"
  ],
  "fieldErrors": {
    "portions": "Порции — целое число от 1",
    "ingredients[0].amount": "Ingredient amount must be positive"
  }
}
```

- Ключи — пути полей: `title`, `time`, `portions`, `ingredients[0].amount`,
  `steps[0].description`.
- Использовать `fieldErrors` для подсветки конкретных полей.
- `details` оставлен для обратной совместимости и человекочитаемого текста.

`HEAD` доступен для всех публичных `GET`-маршрутов; healthcheck можно перевести на `HEAD`.

### Локальный Docker

- `docker compose up --build` поднимает фронт и бэк на `http://localhost:8080`.
- Фронт собирается в статику и раздаётся Spring Boot; Vite dev server с HMR
  используется только при отдельной разработке фронта.
- H2 хранится в volume `receiptbook-data` (`/app/data`).

### Справочники

- `GET /api/categories` — список категорий.
- `GET /api/tags?q=&limit=` — поиск тегов.
- `GET /api/tags/{id}` — тег по идентификатору, `TagDTO {id, title}`; неизвестный id → 404.
- `POST /api/tags` — создание; дубликат по названию → 409.
- `GET /api/ingredients?q=&limit=` — поиск ингредиентов.
- `GET /api/ingredients/{id}` — ингредиент по id, `IngredientDTO {id, name}`; неизвестный id → 404.
- `POST /api/ingredients` — создание; дубликат по названию → 409.
- Прямые ссылки `/tags/{id}` теперь могут получать название через `GET /api/tags/{id}`;
  временный `?title=` можно оставить как fallback.

### Книги, где я со-автор

- `GET /api/books?collaborator=true` — только книги, где текущий пользователь в со-авторах.
- Чужие публичные книги не попадают, даже если они доступны для чтения.
- Гость с `collaborator=true` получает пустой список `200`.
- Комбинируется с `q`, `tagId`, `favorite`; вместе с `authorId` даёт пересечение,
  то есть обычно пустой список.
- Вкладки личного стола: «Мои» — `authorId=<мой id>`, «Со-авторские» — `collaborator=true`.
- Признак для бейджа — `collaborator` в `BookDTO`, а не сравнение `authorId` вручную.

### Видимость и права

- `PRIVATE` — видят автор, админ и со-авторы с любым правом.
- `PUBLIC` — читают все.
- Редактировать книгу/рецепт может автор, админ или со-автор с `WRITE`.
- Удалять — автор, админ или со-автор с `DELETE`.
- Управлять со-авторами — только автор или админ.
- `WRITE` и `DELETE` неявно дают `READ`.
- Чужая приватная книга без прав → `404`, запись без `WRITE` → `403`.
- Для UI использовать `canEdit`, `canDelete`, `canManageCollaborators` из DTO,
  а не сравнивать `authorId` вручную.

### Профиль

- `PATCH /api/users/me` принимает `fullName`, `email`, `password`, `currentPassword`.
- Для смены `email` или `password` обязателен `currentPassword`:
  - отсутствует → 400;
  - неверный → 403.
- Фронт может включать поля email/пароля и отправлять `currentPassword`
  в том же PATCH-запросе.
- `fullName` можно менять без `currentPassword`.

### Сессия и refresh

- `POST /api/auth/login` возвращает access-токен и ставит refresh-cookie.
- `POST /api/auth/refresh` без тела запроса:
  - читает refresh-cookie;
  - ротирует токен и ставит новую cookie;
  - возвращает новый access-токен `{token, tokenType, expiresIn}`.
- `POST /api/auth/logout` отзывает текущий refresh-токен, очищает cookie и возвращает `204`.
- На старте приложения фронт вызывает `POST /api/auth/refresh`:
  - `200` — пользователь авторизован;
  - `401` — пользователь аноним, показываем `/login`.
- При `401` на обычный запрос: один раз вызвать `refresh`, повторить исходный запрос.
  Если refresh вернул `401` — очистить auth и перейти на `/login`.
- При смене email или пароля backend отзывает все refresh-токены пользователя.
  После успешной смены нужно попросить пользователя войти заново.
- Повторное использование старого refresh-токена трактуется как компрометация:
  backend отзывает все сессии пользователя, все последующие refresh дают `401`.

### Google-вход

- `GET /api/auth/providers` — публичный.
  - Если Google настроен: `{ "google": { "clientId": "..." } }`.
  - Если нет: поле `google` отсутствует (`NON_NULL`), кнопку не показывать.
- `POST /api/auth/google` с телом `{ "idToken": "..." }`:
  - `200` — `TokenDTO` + refresh-cookie, как у обычного логина;
  - `401` — токен невалиден, просрочен или email не подтверждён;
  - `503` — Google-вход не настроен.
- `GET /api/config/public` → `{ "mailpitUrl": "http://localhost:8025" }`, если подтверждение email и Mailpit включены;
  иначе `{}`.
  Использовать для подсказки «Не приходит письмо? Посмотреть в Mailpit».
- Backend сам проверяет подпись Google ID token, `iss`, `aud`, `exp` и `email_verified`.
- Если аккаунт с таким verified email уже есть — Google привязывается к нему.
- Иначе создаётся passwordless-пользователь: `hasPassword = false`.
- Passwordless-пользователь может задать пароль через `PATCH /api/users/me` без
  `currentPassword`; после этого `hasPassword = true`, а refresh-сессии отзываются.
- Для реального входа в Google Cloud Console должны быть добавлены Authorized JavaScript origins:
  `http://localhost:5173` и `http://localhost:8080`.

### Со-авторы

Все маршруты требуют авторизации; управляет ими только владелец книги или админ.

- `GET /api/books/{id}/collaborators` → `BookCollaboratorDTO[]`.
- `POST /api/books/{id}/collaborators`:
  ```json
  {
    "email": "user@example.com",
    "permissions": ["READ", "WRITE"]
  }
  ```
  - пользователь не найден → `404`;
  - уже со-автор → `409`;
  - владелец/админ не могут быть со-авторами → `400`.
- `PATCH /api/books/{id}/collaborators/{collaboratorId}`:
  ```json
  { "permissions": ["READ", "DELETE"] }
  ```
- `DELETE /api/books/{id}/collaborators/{collaboratorId}` → `204`.

`BookCollaboratorDTO`:

```json
{
  "id": 1,
  "userId": 2,
  "fullName": "Иван",
  "email": "ivan@example.com",
  "permissions": ["READ", "WRITE"]
}
```

### Предложения изменений

- `POST /api/recipes/{id}/proposals`:
  ```json
  {
    "comment": "Поправил количество соли",
    "payload": { "ingredients": [...], "time": 40 }
  }
  ```
  - `payload` — те же поля, что у PATCH рецепта;
  - только для публичных книг;
  - владелец книги не создаёт предложения (`400`);
  - один `PENDING` на пользователя и рецепт (`409`).
- `GET /api/recipes/{id}/proposals?page=&size=` → `PageDTO<ProposalDTO>`;
  - владелец/админ/`WRITE`-со-автор видит все;
  - остальные — только свои.
- `GET /api/proposals/{id}`.
- `POST /api/proposals/{id}/accept` — применяет изменения; при устаревшей версии
  `409`, статус `CONFLICTED`.
- `POST /api/proposals/{id}/reject`.
- `POST /api/proposals/{id}/withdraw` — только автор предложения.
- `ProposalDTO.payload` содержит только изменённые поля; отсутствующие не сериализуются.
- Явный `null` в payload означает «очистить поле».

### Форки

- `POST /api/books/{id}/fork`:
  - только публичная исходная книга;
  - создаёт `PRIVATE` книгу текущего пользователя;
  - копирует рецепты, шаги, ингредиенты и связи с тегами;
  - `201` + `Location`.
- `BookDTO` форка содержит `forkedFromId` и `forkedFromTitle`.
- Владелец форка сразу может редактировать/удалять его и управлять со-авторами.

### Иконки

- `POST /api/books/{id}/icon` — `multipart/form-data`, поле `file`.
- `DELETE /api/books/{id}/icon`.
- Аналогично `/api/recipes/{id}/icon`.
- Файл получает случайное имя и отдаётся публично: `GET /api/files/{filename}`.
- `iconUrl` указывает на `/api/files/...`, его можно ставить в `<img>` без Bearer.
- Старые `GET /api/books/{id}/icon` и `/api/recipes/{id}/icon` тоже работают.
- PNG/JPEG/WebP, до 5 МБ.
- Менять иконку может владелец, админ или `WRITE`-со-автор.

### Личный экспорт и импорт

- `GET /api/users/me/export?includeFavorites=false&anonymize=true` — только свои книги и рецепты.
- `GET /api/users/me/export?includeFavorites=true` — плюс избранные книги/рецепты.
- `anonymize=true` по умолчанию: без `userEmail` и `authorEmail`.
- `anonymize=false` добавляет email для отладки.
- Ответ — JSON-файл с `formatVersion`, `exportedAt`, `anonymized`, `books`, `favorites`.
- `POST /api/users/me/import` — принимает такой же JSON.
- Импорт переиспользует теги, ингредиенты и категории по названию.
- Новые категории при импорте создаёт только админ, остальным — предупреждение.
- Дубликаты книг/рецептов по названию пропускаются.
- Избранное ищется по названию, отсутствующие объекты пропускаются с warning.
- `createdAt`/`updatedAt` книг и рецептов сохраняются.
- Ответ: `{ booksCreated, recipesCreated, favoritesAdded, skipped, warnings }`.
- Пароли и хеши не экспортируются.

### Ограничение частоты

- При превышении лимита — `429` и заголовок `Retry-After`.
- Логин: 10 попыток / 15 минут с IP, 5 неудачных / 15 минут на email.
- Регистрация: 5 / час с IP.
- Повторное письмо подтверждения: 3 / 15 минут на email, 10 / час с IP.
- Фронту стоит показывать понятное сообщение и не ретраить сразу.

### Отзывы и рейтинги

Отзывы есть и у книг, и у рецептов. Оценивается и книга, и отдельный рецепт.

- `GET /api/books/{id}/reviews?page=&size=` → `PageDTO<ReviewDTO>`.
- `GET /api/books/{id}/reviews/mine` → свой `ReviewDTO` или `404`.
- `GET /api/recipes/{id}/reviews/mine` → свой `ReviewDTO` или `404`.
- `POST /api/books/{id}/reviews`:
  ```json
  { "rating": 4.5, "text": "Отличная книга" }
  ```
- `PATCH /api/book-reviews/{id}` — частичное обновление `rating`/`text`.
- `DELETE /api/book-reviews/{id}`.
- `GET /api/recipes/{id}/reviews?page=&size=` → `PageDTO<ReviewDTO>`.
- `POST /api/recipes/{id}/reviews`.
- `PATCH /api/recipe-reviews/{id}`.
- `DELETE /api/recipe-reviews/{id}`.
- `ReviewDTO`: `id`, `authorId`, `authorName`, `rating`, `text`, `createdAt`, `updatedAt`.

Правила:

- `rating` — `Double` от `0` до `5` с шагом `0.5`;
- `0` допустим и означает «нет звёзд»;
- `text` опционален, до 2000 символов;
- один отзыв на пользователя и объект → повторный `409`;
- автор книги/рецепта не может оценивать свой объект → `400`;
- отзывы доступны только для публичных книг, иначе `404`;
- автор отзыва может менять/удалять свой отзыв, админ — любой;
- `rating` и `reviewCount` в `BookDTO`/`RecipeDTO` пересчитываются автоматически.

Отображение звёзд на фронте:

- 5 звёзд;
- заливка дробная по `rating`, например `4.5` — четыре полные звезды и половина;
- `0` — все звёзды пустые;
- рядом показывать `reviewCount`;
- средний рейтинг округляется на бэкенде до 2 знаков.

### Избранное

- `POST /api/books/{id}/favorite` — добавить книгу в избранное, `204`.
- `DELETE /api/books/{id}/favorite` — убрать, `204`.
- `POST /api/recipes/{id}/favorite`.
- `DELETE /api/recipes/{id}/favorite`.
- `GET /api/books?favorite=true` и `GET /api/recipes?favorite=true` — только избранное.
- В `BookDTO`/`RecipeDTO` поле `favorite` показывает состояние для текущего пользователя.
- Без авторизации `favorite=true` возвращает пустой список.

### Комментарии к предложениям

- `GET /api/proposals/{id}/comments?page=&size=` → `PageDTO<ProposalCommentDTO>`.
- `POST /api/proposals/{id}/comments`:
  ```json
  { "text": "Почему меняем название?", "replyToCommentId": 12 }
  ```
  - `replyToCommentId` опционален;
  - отвечать можно только на комментарий этого же предложения, иначе `403`.
- `DELETE /api/comments/{id}` — автор или админ.
- `ProposalCommentDTO`:
  - `id`, `proposalId`, `authorId`, `authorName`, `text`, `createdAt`;
  - `replyToCommentId`, `replyToAuthorName`, `replyToTextPreview`.
- Список плоский; ответы показывать через `@Имя` и превью родительского текста.
- Комментировать могут владелец книги, админ, `WRITE`-со-автор и автор предложения.

### Уведомления

Только in-app, без email.

- `GET /api/notifications?page=&size=` → `PageDTO<NotificationDTO>`.
- `GET /api/notifications/unread-count` → `{ "count": 3 }`.
- `POST /api/notifications/{id}/read` → `NotificationDTO` с `readAt`.
- `POST /api/notifications/read-all` → `204`.
- `NotificationDTO`: `id`, `type`, `payload`, `createdAt`, `readAt`;
  `targetType` (`BOOK`/`RECIPE`/`PROPOSAL`/`COMMENT`/`RECIPE_DRAFT`) и `targetId` для перехода.
- `PROPOSAL_CREATED` / `PROPOSAL_ACCEPTED` / `PROPOSAL_REJECTED` → `PROPOSAL` + id.
- `COLLABORATOR_ADDED` → `BOOK` + id.
- `DRAFT_EXPIRING` → `RECIPE_DRAFT` + id черновика.
- `type`: `PROPOSAL_CREATED`, `PROPOSAL_ACCEPTED`, `PROPOSAL_REJECTED`,
  `COLLABORATOR_ADDED`, `DRAFT_EXPIRING`.
- `payload` — готовый текст для показа.

### Поиск

- `q` разбивается по пробелам; каждое слово должно встретиться в названии или описании.
- Несколько слов работают как `AND`.
- Поиск одинаково работает на H2 и PostgreSQL.
- Полнотекстовый поиск — будущий этап.

### Админ-панель

Все маршруты требуют роль `ADMIN` (проверяется по актуальной роли из БД).

- `GET /api/admin/users?page=&size=&sort=&q=&role=` → `PageDTO<UserDTO>`.
  - `UserDTO` содержит `emailVerified`, `enabled`, `blockedAt`, `blockedUntil`, `blockReason`.
- `PATCH /api/admin/users/{id}/role`:
  ```json
  { "role": "ADMIN" }
  ```
  - нельзя снять роль с себя;
  - нельзя убрать последнего админа.
- `POST /api/admin/users/{id}/block`:
  ```json
  { "reason": "Спам", "until": "2030-01-01T00:00:00Z" }
  ```
  - `until` можно не передавать — бессрочно;
  - причина обязательна.
- `POST /api/admin/users/{id}/unblock`.
- `POST /api/admin/users/{id}/reset-password` → `{ "temporaryPassword": "..." }`;
  пароль показывается один раз.
- `POST /api/admin/categories`, `PATCH /api/admin/categories/{id}`,
  `DELETE /api/admin/categories/{id}`.
  - удаление используемой категории → `409`.

### Подтверждение email

- `POST /api/auth/verify-email`:
  ```json
  { "token": "..." }
  ```
- `POST /api/auth/resend-verification`:
  ```json
  { "email": "user@example.com" }
  ```
  всегда `202`.
- Если подтверждение email включено, после регистрации вход запрещён
  (`403`, `"Email is not verified"`), пока email не подтверждён.
- По умолчанию подтверждение выключено во всех профилях: пользователь сразу активен.
  Включить: `APP_AUTH_EMAIL_VERIFICATION_ENABLED=true`.
- `UserDTO.emailVerified` показывает статус.
- Ссылка в письме ведёт на фронтовый маршрут `/verify-email?token=...`.
- При включённом подтверждении письмо уходит на реальную почту через SMTP; копия может дублироваться в Mailpit.
- `GET /api/config/public` отдаёт `mailpitUrl` только если подтверждение email включено и Mailpit включён.
- Если включить подтверждение, письма также видны в Mailpit: `http://localhost:8025`.

### Аудит

- `BookDTO` и `RecipeDTO` содержат:
  - `createdById`, `createdByName`;
  - `updatedById`, `updatedByName`.
- Для старых записей значения могут быть `null`.

### CORS

- Для локальной разработки разрешены `http://localhost:*` и `http://127.0.0.1:*`
  с `credentials: true`.
- Vite proxy `/api` → `http://localhost:8080` сохраняет same-origin, поэтому cookie
  работают и без прямого CORS.

### SPA-маршруты

Прямые заходы и F5 работают для:

- `/verify-email`
- `/favorites`
- `/notifications`
- `/settings`
- `/proposals/**`
- `/recipe-drafts/**`
- `/admin/**`

### Теги

- `GET /api/tags` и `GET /api/tags/{id}` учитывают доступ пользователя.
- Тег чужой приватной книги скрыт, `GET /api/tags/{id}` → `404`.
- Теги без использований остаются видимыми.

### Шрифты

- `fontFamily` в `BookDTO`/`RecipeDTO`, create и patch DTO.
- Значения — идентификаторы каталога: `DEFAULT`, `INTER`, `MANROPE`, `GOLOS_TEXT`, `LITERATA`,
  `LORA`, `PT_SERIF`, `SOURCE_SERIF_4`, `JETBRAINS_MONO`, `CAVEAT`, `NEUCHA`.
- Источник истины — `GET /api/config/public` → `fontFamilies`: показывать автору только этот список.
- Регистр не важен: `lora` сохранится как `LORA`.
- Неизвестный id → `400` с `fieldErrors.fontFamily` и перечислением допустимых.
- В PATCH `fontFamily: null` сбрасывает в `DEFAULT`; отсутствие поля ничего не меняет.
- Старые значения `SERIF`/`MONO` больше не принимаются: миграция перевела их
  в `LITERATA` и `JETBRAINS_MONO`.
- При импорте неизвестный шрифт заменяется на `DEFAULT`, а в `warnings` появляется строка
  `Unknown font family, applied DEFAULT: …`.

### Временные рецепты (черновики со скриншотами)

Черновик — личная корзина скриншотов рецепта. Разбор скриншотов появится отдельным этапом;
сейчас бэкенд только хранит изображения, срок жизни и уведомления.

- Авторизация обязательна для всех маршрутов. Черновик виден только владельцу:
  чужой `id` даёт `404`, а не `403`.
- Черновик не привязан к книге. Книга выбирается при сохранении обычного рецепта.

Эндпоинты:

- `POST /api/recipe-drafts` → `201`, `RecipeDraftDTO` (пустой черновик).
- `GET /api/recipe-drafts?page=&size=` → `PageDTO<RecipeDraftDTO>`, новые первыми.
- `GET /api/recipe-drafts/{id}` → `RecipeDraftDTO`.
- `POST /api/recipe-drafts/{id}/screenshots`, `multipart/form-data`, поле `file` → `RecipeDraftDTO`.
- `DELETE /api/recipe-drafts/{id}/screenshots/{screenshotId}` → `RecipeDraftDTO`.
- `DELETE /api/recipe-drafts/{id}` → `204`.

`RecipeDraftDTO`:

```json
{
  "id": 12,
  "createdAt": "2026-12-14T11:02:00",
  "expiresAt": "2027-01-14T11:02:00",
  "screenshots": [
    { "id": 41, "url": "/api/files/9f1c....png", "sortOrder": 1, "sizeBytes": 112205 }
  ]
}
```

- `sortOrder` начинается с 1, задаёт порядок страниц. Поле называется `sortOrder`,
  а не `position`: `position` — зарезервированное слово в PostgreSQL.
- `expiresAt = createdAt + срок жизни` (31 день). Сервер отдаёт абсолютное время,
  счётчик считает фронт: `Math.ceil((new Date(expiresAt) - Date.now()) / 86400000)`.
- `url` открывается без Bearer: `/api/files/{uuid}` — публичный путь, как у иконок.
  Подходит для `<img src>` напрямую.

Лимиты и ошибки:

- один скриншот — PNG/JPEG/WebP до 7 МБ и 8192 px по стороне → `400`;
- больше 10 скриншотов в черновике → `400`, текст в `message`;
- больше 20 активных черновиков → `400`;
- 100 МБ суммарно по всем черновикам пользователя → `400`;
- файл больше транспортного лимита (7 МБ) → `400`, а не `500`;
- удаление несуществующего скриншота или черновика → `404`.

Жизненный цикл:

- черновик живёт 31 день, потом бэкенд удаляет его вместе с файлами;
- за 7 дней до удаления начинает приходить уведомление `DRAFT_EXPIRING`
  с `targetType = RECIPE_DRAFT` и `targetId` черновика;
- уведомление приходит раз в день, но не больше одного непрочитанного на черновик:
  прочитал — придёт снова на следующий день, не прочитал — не дублируется;
- `payload` — готовый текст вида «Черновик с 3 скриншотами от 14 декабря удалится через 5 дней».

Рекомендуемый UI:

- в форме рецепта — блок «Скриншоты», загрузка нескольких файлов подряд
  (по одному запросу на файл);
- список черновиков — карточки с превью первого скриншота, числом страниц
  и остатком дней из `expiresAt`;
- переход из уведомления — на `/recipe-drafts/{id}`: SPA-fallback для `/recipe-drafts/**`
  уже отдаёт `index.html`.
