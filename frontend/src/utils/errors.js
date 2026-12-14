const STATUS_MESSAGES = {
  400: 'Проверьте введённые данные',
  401: 'Требуется вход в аккаунт',
  403: 'Недостаточно прав для этого действия',
  404: 'Не найдено или нет доступа',
  409: 'Конфликт данных: возможно, запись уже изменили',
  429: 'Слишком много попыток. Попробуйте позже',
  500: 'Ошибка на сервере',
}

// Сервер отвечает по-английски; известные сообщения переводим, чтобы текст был понятен
const SERVER_MESSAGES = {
  'Authentication required': 'Требуется вход в аккаунт',
  'Invalid email or password': 'Неверный email или пароль',
  'Access denied': 'Недостаточно прав для этого действия',
  'Current password is required to change email or password':
    'Чтобы изменить email или пароль, введите текущий пароль',
  'Current password is incorrect': 'Текущий пароль неверен',
  'Full name must not be blank': 'Имя не может быть пустым',
  'Email must not be blank': 'Email не может быть пустым',
  'Invalid request data': 'Проверьте введённые данные',
  'Malformed request body': 'Не удалось прочитать данные запроса',
  'Refresh token is required': 'Сессия истекла, войдите заново',
  'Email is not verified': 'Email не подтверждён. Проверьте почту и перейдите по ссылке из письма',
  'Invalid or expired verification token':
    'Ссылка подтверждения недействительна или устарела. Запросите новое письмо',
  'Too many requests, try again later': 'Слишком много попыток. Попробуйте позже',
  'Google login is not configured': 'Вход через Google не настроен',
  'Invalid Google token': 'Google не подтвердил вход. Попробуйте ещё раз',
  'Google email is not verified': 'Google не подтвердил email этого аккаунта',
  'Review already exists': 'Вы уже оставили отзыв. Отредактируйте существующий',
  'Rating must be between 0 and 5': 'Оценка должна быть от 0 до 5',
  'Rating must be a multiple of 0.5': 'Оценка должна быть кратна 0,5',
  'Book author cannot review own book': 'Автор не может оценивать свою книгу',
  'Recipe author cannot review own recipe': 'Автор не может оценивать свой рецепт',
  'Image file is required': 'Выберите файл изображения',
  'Image is too large': 'Файл изображения слишком большой',
  'Only PNG, JPEG and WebP images are supported': 'Поддерживаются PNG, JPEG и WebP',
  'Unsupported image format': 'Не удалось прочитать изображение. Используйте PNG, JPEG или WebP',
  'Image dimensions are too large': 'Слишком большие размеры изображения',
  'Failed to read image': 'Не удалось прочитать файл изображения',
  'Draft screenshots storage limit exceeded':
    'Закончилось место под скриншоты черновиков (100 МБ). Удалите лишние черновики',
  'File not found': 'Файл не найден',
  'Book owner or administrator cannot be a collaborator':
    'Владельца книги и администратора нельзя добавить со-автором',
  'User is already a collaborator': 'Этот пользователь уже со-автор',
  'Proposals are accepted only for public books':
    'Предложения принимаются только для публичных книг',
  'Book owner edits the recipe directly': 'Вы владелец книги — рецепт можно менять напрямую',
  'Proposal payload must contain at least one change':
    'В предложении нет изменений',
  'Pending proposal already exists': 'У вас уже есть предложение к этому рецепту на рассмотрении',
  'Only the proposal author can withdraw it': 'Отозвать предложение может только его автор',
  'Proposal is no longer pending': 'Предложение уже рассмотрено',
  'Proposal conflicts with the current recipe version':
    'Рецепт изменился после создания предложения — применить его нельзя',
  'Cannot reply to a comment from another proposal':
    'Нельзя ответить на комментарий из другого предложения',
  'Administrator cannot block self': 'Администратор не может заблокировать себя',
  'Administrator cannot remove own admin role':
    'Администратор не может снять с себя роль администратора',
  'Cannot remove the last administrator': 'Нельзя снять роль с последнего администратора',
  'Cannot block the last administrator': 'Нельзя заблокировать последнего администратора',
  'Block expiration must be in the future': 'Срок блокировки должен быть в будущем',
  'Category is used by recipes': 'Категорию используют рецепты — удалить нельзя',
  'Unsupported export format version': 'Неизвестная версия файла экспорта',
  'Comments must not be blank': 'Комментарий не может быть пустым',
}

// Правила для сообщений, которые сервер собирает динамически («X with id 5 not found»)
const SERVER_MESSAGE_RULES = [
  [/^User with email .+ already exists$/i, 'Пользователь с таким email уже зарегистрирован'],
  [/^User with email .+ not found$/i, 'Пользователь с таким email не найден'],
  [/^User with id \d+ not found$/i, 'Пользователь не найден'],
  [/^Tag with id \d+ not found$/i, 'Тег не найден'],
  [/^Book with id \d+ not found$/i, 'Книга не найдена'],
  [/^Recipe with id \d+ not found$/i, 'Рецепт не найден'],
  [/^Review with id \d+ not found$/i, 'Отзыв не найден'],
  [/^Notification with id \d+ not found$/i, 'Уведомление не найдено'],
  [/^Category with name .+ already exists$/i, 'Категория с таким названием уже существует'],
  [/^Category with id \d+ not found$/i, 'Категория не найдена'],
  [/^Collaborator with id \d+ not found$/i, 'Со-автор не найден'],
  [/^Proposal with id \d+ not found$/i, 'Предложение не найдено'],
  [/^Comment with id \d+ not found$/i, 'Комментарий не найден'],
  [/^Recipe draft with id \d+ not found$/i, 'Черновик не найден'],
  [/^Screenshot with id \d+ not found$/i, 'Скриншот не найден'],
  [/^Maximum number of drafts per user is (\d+)$/i, 'Достигнут лимит черновиков: $1'],
  [
    /^Maximum number of screenshots per draft is (\d+)$/i,
    'В черновике может быть не больше $1 скриншотов',
  ],
  [/^Book icon not found$/i, 'У книги нет иконки'],
  [/^Recipe icon not found$/i, 'У рецепта нет иконки'],
  [/already exists$/i, 'Такая запись уже существует'],
  [/not found$/i, 'Не найдено или нет доступа'],
  [/don't have permission/i, 'Недостаточно прав для этого действия'],
]

function translateServerMessage(message) {
  if (SERVER_MESSAGES[message]) {
    return SERVER_MESSAGES[message]
  }

  for (const [pattern, replacement] of SERVER_MESSAGE_RULES) {
    if (pattern.test(message)) {
      return replacement
    }
  }

  return message
}

const FIELD_LABELS = {
  fullName: 'Имя',
  email: 'Email',
  password: 'Пароль',
  currentPassword: 'Текущий пароль',
  title: 'Название',
  description: 'Описание',
  time: 'Время',
  portions: 'Порции',
  calories: 'Калории',
  bookId: 'Книга',
  categoryId: 'Категория',
  tagIds: 'Теги',
  fontFamily: 'Шрифт',
  ingredients: 'Ингредиенты',
  steps: 'Шаги',
  difficulty: 'Сложность',
  cuisine: 'Кухня',
  amount: 'Количество',
  unit: 'Единица измерения',
  rating: 'Оценка',
  text: 'Текст отзыва',
}

const CONSTRAINT_MESSAGES = [
  [/must not be blank/i, 'не может быть пустым'],
  [/must not be null/i, 'обязательное поле'],
  [/must be a well-formed email address/i, 'некорректный email'],
  [/size must be between (\d+) and (\d+)/i, (match) => `длина должна быть от ${match[1]} до ${match[2]} символов`],
  [/must be greater than or equal to (\d+)/i, (match) => `значение должно быть не меньше ${match[1]}`],
  [/must be greater than (\d+)/i, (match) => `значение должно быть больше ${match[1]}`],
  [/must be less than or equal to (\d+)/i, (match) => `значение должно быть не больше ${match[1]}`],
  [/^Unknown font family/i, 'неизвестный шрифт, выберите шрифт из списка'],
]

function translateDetail(detail) {
  const text = String(detail).trim()
  const separator = text.indexOf(':')

  if (separator === -1) {
    return text
  }

  const field = text.slice(0, separator).trim()
  const rest = text.slice(separator + 1).trim()
  const label = FIELD_LABELS[field] || field

  for (const [pattern, replacement] of CONSTRAINT_MESSAGES) {
    const match = rest.match(pattern)

    if (match) {
      const message = typeof replacement === 'function' ? replacement(match) : replacement
      return `${label}: ${message}`
    }
  }

  return `${label}: ${rest}`
}

// Бэкенд присылает details строкой вида "[email: must not be blank]", реже — массивом
function normalizeDetails(details) {
  if (Array.isArray(details)) {
    return details.filter((item) => typeof item === 'string' && item.trim())
  }

  if (typeof details === 'string') {
    const inner = details.trim().replace(/^\[/, '').replace(/\]$/, '')

    if (!inner) {
      return []
    }

    return inner
      .split(/,\s*(?=[A-Za-z_$][\w$]*\s*:)/)
      .map((item) => item.trim())
      .filter(Boolean)
  }

  return []
}

/**
 * Достаёт серверные ошибки по полям из ответа 400.
 * Ключи — пути вида `title`, `portions`, `ingredients[0].amount`.
 * @param {object} error ошибка RTK Query
 * @returns {Record<string, string>|null} карта ошибок или null
 */
export function getFieldErrors(error) {
  const fieldErrors = error?.data?.fieldErrors

  if (!fieldErrors || typeof fieldErrors !== 'object') {
    return null
  }

  const entries = Object.entries(fieldErrors).filter(
    ([path, message]) => typeof path === 'string' && typeof message === 'string' && message.trim(),
  )

  return entries.length ? Object.fromEntries(entries) : null
}

export function getApiErrorMessage(error, fallback = '') {
  if (!error) {
    return fallback
  }

  if (error.status === 'FETCH_ERROR') {
    return 'Сервер недоступен. Проверьте, что backend запущен на http://localhost:8080'
  }

  if (error.status === 'TIMEOUT_ERROR') {
    return 'Сервер не ответил вовремя. Попробуйте ещё раз'
  }

  if ('data' in error) {
    const data = error.data

    if (typeof data === 'string' && data.trim()) {
      return data
    }

    if (data && typeof data === 'object') {
      const details = normalizeDetails(data.details).map(translateDetail)

      if (details.length > 0) {
        return details.join('; ')
      }

      const serverMessage = typeof data.message === 'string' ? data.message.trim() : ''

      if (serverMessage) {
        return translateServerMessage(serverMessage)
      }

      if (STATUS_MESSAGES[error.status]) {
        return STATUS_MESSAGES[error.status]
      }
    }

    if (STATUS_MESSAGES[error.status]) {
      return STATUS_MESSAGES[error.status]
    }

    if (error.status) {
      return `Ошибка запроса (${error.status})`
    }
  }

  if (typeof error.message === 'string' && error.message.trim()) {
    return error.message
  }

  return fallback || 'Не удалось выполнить запрос'
}

/**
 * Проверяет, что вход отклонён из-за неподтверждённого email.
 * @param {object} error ошибка RTK Query
 * @returns {boolean}
 */
export function isEmailNotVerified(error) {
  return (
    error?.status === 403 &&
    typeof error?.data?.message === 'string' &&
    /email is not verified/i.test(error.data.message)
  )
}
