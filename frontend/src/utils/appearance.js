export const FONTS_STORAGE_KEY = 'receiptbook:fonts'

/**
 * Варианты шрифта текста книг и рецептов.
 * `default` — системный шрифт приложения, `serif` и `mono` — альтернативы.
 */
export const fontOptions = [
  { value: 'default', label: 'Как в приложении', hint: 'Без изменений' },
  { value: 'serif', label: 'Книжный', hint: 'С засечками' },
  { value: 'mono', label: 'Машинописный', hint: 'Моноширинный' },
]

/** Личный шрифт «как у книги»: берём `fontFamily` из DTO. */
export const serverFontOption = {
  value: 'server',
  label: 'Как у книги',
  hint: 'Шрифт автора',
}

const FONT_STACKS = {
  serif: 'Cambria, Georgia, "Times New Roman", "Noto Serif", serif',
  mono: 'ui-monospace, SFMono-Regular, "Courier New", monospace',
}

const API_TO_KEY = { DEFAULT: 'default', SERIF: 'serif', MONO: 'mono' }
const KEY_TO_API = { default: 'DEFAULT', serif: 'SERIF', mono: 'MONO' }

const KINDS = ['book', 'recipe']

/**
 * `fontFamily` из API → локальный ключ.
 * @param {string|null|undefined} value
 * @returns {'default'|'serif'|'mono'}
 */
export function fontFromApi(value) {
  return API_TO_KEY[value] ?? 'default'
}

/**
 * Локальный ключ → `fontFamily` для PATCH.
 * @param {string|null|undefined} value
 * @returns {'DEFAULT'|'SERIF'|'MONO'}
 */
export function fontToApi(value) {
  return KEY_TO_API[value] ?? 'DEFAULT'
}

/**
 * @param {string|null|undefined} value
 * @returns {boolean}
 */
export function isValidFont(value) {
  return value === 'default' || Object.prototype.hasOwnProperty.call(FONT_STACKS, value)
}

/**
 * Общая настройка может быть «как у книги» (`server`).
 * @param {string|null|undefined} value
 * @returns {boolean}
 */
export function isValidGlobalFont(value) {
  return value === 'server' || isValidFont(value)
}

/**
 * CSS-стек для выбранного шрифта. Для `default`/`server` возвращает null —
 * тогда страница не переопределяет шрифт.
 * @param {string|null|undefined} value
 * @returns {string|null}
 */
export function fontStack(value) {
  return FONT_STACKS[value] ?? null
}

/**
 * @returns {{global: string, book: Record<string, string>, recipe: Record<string, string>}}
 */
export function defaultFontSettings() {
  return { global: 'server', book: {}, recipe: {} }
}

function normalizeSettings(value) {
  const settings = defaultFontSettings()

  if (!value || typeof value !== 'object') {
    return settings
  }

  // миграция: раньше `default` был значением по умолчанию и означал «шрифт приложения»;
  // теперь по умолчанию показываем шрифт автора
  if (value.global === 'default') {
    settings.global = 'server'
  } else if (isValidGlobalFont(value.global)) {
    settings.global = value.global
  }

  for (const kind of KINDS) {
    const map = value[kind]

    if (!map || typeof map !== 'object') {
      continue
    }

    for (const [id, font] of Object.entries(map)) {
      if (isValidFont(font)) {
        settings[kind][id] = font
      }
    }
  }

  return settings
}

/**
 * Читает настройки шрифтов из localStorage (приватный режим не роняет страницу).
 * @returns {{global: string, book: Record<string, string>, recipe: Record<string, string>}}
 */
export function readFontSettings() {
  try {
    const raw = window.localStorage.getItem(FONTS_STORAGE_KEY)

    return raw ? normalizeSettings(JSON.parse(raw)) : defaultFontSettings()
  } catch {
    return defaultFontSettings()
  }
}

/**
 * @param {{global: string, book: Record<string, string>, recipe: Record<string, string>}} settings
 */
export function writeFontSettings(settings) {
  try {
    window.localStorage.setItem(FONTS_STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // приватный режим или переполнение — настройка просто не сохранится
  }
}

/**
 * Шрифт для конкретной книги/рецепта.
 *
 * Приоритет: личное переопределение → общая настройка → `fontFamily` с сервера
 * (`serverFont`, по умолчанию `default`).
 *
 * @param {object} settings
 * @param {'book'|'recipe'} kind
 * @param {number|string|undefined} id
 * @param {'default'|'serif'|'mono'} [serverFont]
 * @returns {string}
 */
export function resolveFont(settings, kind, id, serverFont = 'default') {
  const override = settings?.[kind]?.[String(id)]

  if (isValidFont(override)) {
    return override
  }

  if (settings?.global === 'server') {
    return isValidFont(serverFont) ? serverFont : 'default'
  }

  return isValidGlobalFont(settings?.global) ? settings.global : 'server'
}

/**
 * @param {object} settings
 * @param {string} font
 * @returns {object} новые настройки
 */
export function withGlobalFont(settings, font) {
  return { ...settings, global: isValidGlobalFont(font) ? font : 'server' }
}

/**
 * Ставит или сбрасывает (`inherit`) шрифт конкретной книги/рецепта.
 * @param {object} settings
 * @param {'book'|'recipe'} kind
 * @param {number|string} id
 * @param {string} font
 * @returns {object} новые настройки
 */
export function withEntityFont(settings, kind, id, font) {
  const map = { ...(settings?.[kind] ?? {}) }
  const key = String(id)

  if (font === 'inherit') {
    delete map[key]
  } else if (isValidFont(font)) {
    map[key] = font
  }

  return { ...settings, [kind]: map }
}

/**
 * Инлайн-стиль для обёртки страницы книги/рецепта.
 * @param {string} font
 * @returns {{fontFamily: string}|undefined}
 */
export function contentFontStyle(font) {
  const stack = fontStack(font)

  return stack ? { fontFamily: stack } : undefined
}
