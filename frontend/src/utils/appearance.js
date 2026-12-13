export const FONTS_STORAGE_KEY = 'receiptbook:fonts'

/**
 * Варианты шрифта для текста книг и рецептов.
 * `default` — системный шрифт приложения, `serif` и `mono` — альтернативы.
 */
export const fontOptions = [
  { value: 'default', label: 'Как в приложении', hint: 'Без изменений' },
  { value: 'serif', label: 'Книжный', hint: 'С засечками' },
  { value: 'mono', label: 'Машинописный', hint: 'Моноширинный' },
]

const FONT_STACKS = {
  serif: 'Cambria, Georgia, "Times New Roman", "Noto Serif", serif',
  mono: 'ui-monospace, SFMono-Regular, "Courier New", monospace',
}

const KINDS = ['book', 'recipe']

/**
 * @param {string|null|undefined} value
 * @returns {boolean}
 */
export function isValidFont(value) {
  return value === 'default' || Object.prototype.hasOwnProperty.call(FONT_STACKS, value)
}

/**
 * CSS-стек для выбранного шрифта. Для `default` возвращает null — тогда
 * страница не переопределяет шрифт приложения.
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
  return { global: 'default', book: {}, recipe: {} }
}

function normalizeSettings(value) {
  const settings = defaultFontSettings()

  if (!value || typeof value !== 'object') {
    return settings
  }

  if (isValidFont(value.global)) {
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
 * Шрифт для конкретной книги/рецепта: личное переопределение важнее общего.
 * @param {object} settings
 * @param {'book'|'recipe'} kind
 * @param {number|string|undefined} id
 * @returns {string}
 */
export function resolveFont(settings, kind, id) {
  const override = settings?.[kind]?.[String(id)]

  return isValidFont(override) ? override : settings?.global ?? 'default'
}

/**
 * @param {object} settings
 * @param {string} font
 * @returns {object} новые настройки
 */
export function withGlobalFont(settings, font) {
  return { ...settings, global: isValidFont(font) ? font : 'default' }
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
