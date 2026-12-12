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
  - книги: `title`, `createdAt`, `updatedAt`;
  - рецепты: `title`, `createdAt`, `updatedAt`, `time`, `calories`.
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
  - `forkedFromId`, `forkedFromTitle` — только для форков.
- `RecipeDTO`:
  - `description`, `sources`, `portions`, `calories`, `category` могут отсутствовать;
  - `difficulty`/`cuisine` — `UNKNOWN`, если не указаны;
  - `tags`, `steps`, `ingredients` — `[]`, если пусто;
  - `canEdit`, `canDelete` наследуются от книги.
- `UserDTO` содержит `hasPassword`: `false` для passwordless-аккаунта Google.
- Не выводить поля, которых нет в API: иконки, рейтинг, комментарии.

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
- `POST /api/ingredients` — создание; дубликат по названию → 409.
- Прямые ссылки `/tags/{id}` теперь могут получать название через `GET /api/tags/{id}`;
  временный `?title=` можно оставить как fallback.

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

### Форки

- `POST /api/books/{id}/fork`:
  - только публичная исходная книга;
  - создаёт `PRIVATE` книгу текущего пользователя;
  - копирует рецепты, шаги, ингредиенты и связи с тегами;
  - `201` + `Location`.
- `BookDTO` форка содержит `forkedFromId` и `forkedFromTitle`.
- Владелец форка сразу может редактировать/удалять его и управлять со-авторами.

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
- После регистрации вход запрещён (`403`, `"Email is not verified"`), пока email не подтверждён.
- `UserDTO.emailVerified` показывает статус.
- Ссылка в письме ведёт на фронтовый маршрут `/verify-email?token=...`.
- Локально письма видны в Mailpit: `http://localhost:8025`.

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
