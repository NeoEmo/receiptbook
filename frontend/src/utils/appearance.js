import {
  apiFontLabel,
  fallbackServerFontIds,
  fontKeyFromApi,
  getCatalogFont,
  toApiFontId,
} from './fontCatalog'

export const FONTS_STORAGE_KEY = 'receiptbook:fonts'

/** Шрифт приложения по умолчанию. */
export const defaultFontOption = {
  value: 'default',
  label: 'Как в приложении',
  hint: 'Без изменений',
}

/**
 * Старые системные пресеты. Новым авторам они уже не показываются:
 * сервер принимает каталог Fontsource, а эти значения нужны только для
 * миграции сохранённых настроек.
 */
export const fontOptions = [
  defaultFontOption,
  { value: 'serif', label: 'Книжный', hint: 'С засечками' },
  { value: 'mono', label: 'Машинописный', hint: 'Моноширинный' },
]

/** Личный шрифт «как у книги»: берём `fontFamily` из DTO. */
export const serverFontOption = {
  value: 'server',
  label: 'Как у книги',
  hint: 'Шрифт автора',
}

const SYSTEM_FONT_STACKS = {
  serif: 'Cambria, Georgia, "Times New Roman", "Noto Serif", serif',
  mono: 'ui-monospace, SFMono-Regular, "Courier New", monospace',
}

// V16 перевела SERIF/MONO в LITERATA/JETBRAINS_MONO; локальные настройки
// мигрируем так же, чтобы читатель увидел тот же шрифт, что и остальные.
const LEGACY_LOCAL_FONTS = {
  serif: 'literata',
  mono: 'jetbrains-mono',
}

const KINDS = ['book', 'recipe']

/** Размеры текста для личного чтения. */
export const readingSizeOptions = [
  { value: 'sm', label: 'Мелкий', scale: 0.94 },
  { value: 'md', label: 'Обычный', scale: 1 },
  { value: 'lg', label: 'Крупный', scale: 1.1 },
  { value: 'xl', label: 'Очень крупный', scale: 1.2 },
]

/** Интерлиньяж для основного текста. */
export const lineHeightOptions = [
  { value: 'compact', label: 'Плотный', lineHeight: 1.45 },
  { value: 'normal', label: 'Обычный', lineHeight: null },
  { value: 'loose', label: 'Свободный', lineHeight: 1.75 },
]

// Tailwind v4 считает text-* из CSS-переменных, поэтому масштаб можно
// применять точечно на обёртке страницы, не переписывая компоненты.
const TEXT_TOKENS = [
  ['xs', 0.75],
  ['sm', 0.875],
  ['base', 1],
  ['lg', 1.125],
  ['xl', 1.25],
]

function isValidReadingSize(value) {
  return readingSizeOptions.some((option) => option.value === value)
}

function isValidLineHeight(value) {
  return lineHeightOptions.some((option) => option.value === value)
}

/**
 * `fontFamily` из API → идентификатор каталога.
 * Старые `SERIF`/`MONO` тоже понимаются: они ведут в `literata`/`jetbrains-mono`.
 * @param {string|null|undefined} value
 * @returns {string}
 */
export function fontFromApi(value) {
  return fontKeyFromApi(value)
}

/**
 * Идентификатор каталога → `fontFamily` для create/PATCH.
 * Старые локальные `serif`/`mono` переводятся в новые серверные id.
 * @param {string|null|undefined} value
 * @returns {string}
 */
export function fontToApi(value) {
  if (!value || value === 'default') {
    return 'DEFAULT'
  }

  return toApiFontId(LEGACY_LOCAL_FONTS[value] ?? value)
}

/**
 * Строит вариант шрифта для автора по серверному идентификатору.
 * @param {string} value id из `GET /api/config/public` → `fontFamilies`
 * @returns {{value: string, label: string, hint: string}}
 */
export function fontOptionFromApiId(value) {
  const api = String(value ?? '').trim().toUpperCase()

  if (!api || api === 'DEFAULT') {
    return defaultFontOption
  }

  const font = getCatalogFont(fontKeyFromApi(api))

  if (font) {
    return { value: font.id, label: font.label, hint: font.hint }
  }

  // сервер разрешил шрифт, которого нет в локальной сборке: показываем его
  // без превью, но сохранить сможем — id округлится обратно в API
  return {
    value: api.toLowerCase().replace(/_/g, '-'),
    label: apiFontLabel(api),
    hint: 'Серверный шрифт',
  }
}

/**
 * Варианты шрифта, разрешённые сервером. Без конфига берём весь локальный
 * каталог — наборы по умолчанию на бэкенде и фронте совпадают.
 * @param {string[]|null|undefined} ids
 * @returns {Array<{value: string, label: string, hint: string}>}
 */
export function serverFontOptions(ids) {
  const source = Array.isArray(ids) && ids.length ? ids : fallbackServerFontIds

  return source.map(fontOptionFromApiId)
}

function migrateLocalFont(value) {
  return LEGACY_LOCAL_FONTS[value] ?? value
}

/**
 * @param {string|null|undefined} value
 * @returns {boolean}
 */
export function isValidFont(value) {
  return (
    value === 'default' ||
    Object.prototype.hasOwnProperty.call(SYSTEM_FONT_STACKS, value) ||
    Boolean(getCatalogFont(value))
  )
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
 * В переопределении конкретной книги/рецепта можно попросить «шрифт автора»
 * (`server`) — он важнее общей настройки, но не сохраняется на сервер.
 * @param {string|null|undefined} value
 * @returns {boolean}
 */
function isValidEntityFont(value) {
  return value === 'server' || isValidFont(value)
}

/**
 * CSS-стек для выбранного шрифта. Для `default`/`server` возвращает null —
 * тогда страница не переопределяет шрифт.
 * @param {string|null|undefined} value
 * @returns {string|null}
 */
export function fontStack(value) {
  const catalogFont = getCatalogFont(value)

  if (catalogFont) {
    return catalogFont.stack
  }

  return SYSTEM_FONT_STACKS[value] ?? null
}

/**
 * @returns {{global: string, size: string, lineHeight: string, book: Record<string, string>, recipe: Record<string, string>}}
 */
export function defaultFontSettings() {
  return {
    global: 'server',
    size: 'md',
    lineHeight: 'normal',
    book: {},
    recipe: {},
  }
}

function normalizeSettings(value) {
  const settings = defaultFontSettings()

  if (!value || typeof value !== 'object') {
    return settings
  }

  // миграция: раньше `default` был значением по умолчанию и означал «шрифт приложения»;
  // теперь по умолчанию показываем шрифт автора
  const global = value.global === 'default' ? 'server' : migrateLocalFont(value.global)

  if (isValidGlobalFont(global)) {
    settings.global = global
  }

  if (isValidReadingSize(value.size)) {
    settings.size = value.size
  }

  if (isValidLineHeight(value.lineHeight)) {
    settings.lineHeight = value.lineHeight
  }

  for (const kind of KINDS) {
    const map = value[kind]

    if (!map || typeof map !== 'object') {
      continue
    }

    for (const [id, font] of Object.entries(map)) {
      const migrated = migrateLocalFont(font)

      if (isValidEntityFont(migrated)) {
        settings[kind][id] = migrated
      }
    }
  }

  return settings
}

/**
 * Читает настройки шрифтов из localStorage (приватный режим не роняет страницу).
 * @returns {object}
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
 * @param {object} settings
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

  if (override === 'server') {
    return isValidFont(serverFont) ? serverFont : 'default'
  }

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
  const migrated = migrateLocalFont(font)

  return { ...settings, global: isValidGlobalFont(migrated) ? migrated : 'server' }
}

/**
 * @param {object} settings
 * @param {'sm'|'md'|'lg'|'xl'} size
 * @returns {object}
 */
export function withReadingSize(settings, size) {
  return { ...settings, size: isValidReadingSize(size) ? size : 'md' }
}

/**
 * @param {object} settings
 * @param {'compact'|'normal'|'loose'} lineHeight
 * @returns {object}
 */
export function withLineHeight(settings, lineHeight) {
  return { ...settings, lineHeight: isValidLineHeight(lineHeight) ? lineHeight : 'normal' }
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
  const migrated = migrateLocalFont(font)

  if (font === 'inherit') {
    delete map[key]
  } else if (isValidEntityFont(migrated)) {
    map[key] = migrated
  }

  return { ...settings, [kind]: map }
}

/**
 * Инлайн-стиль для обёртки страницы книги/рецепта: шрифт, размер и интерлиньяж.
 * @param {string} font
 * @param {'sm'|'md'|'lg'|'xl'} [size]
 * @param {'compact'|'normal'|'loose'} [lineHeight]
 * @returns {object|undefined}
 */
export function contentTypographyStyle(font, size = 'md', lineHeight = 'normal') {
  const stack = fontStack(font)
  const sizeOption = readingSizeOptions.find((option) => option.value === size)
  const lineOption = lineHeightOptions.find((option) => option.value === lineHeight)

  const style = {}

  if (stack) {
    style.fontFamily = stack
  }

  if (sizeOption && sizeOption.scale !== 1) {
    for (const [token, rem] of TEXT_TOKENS) {
      style[`--text-${token}`] = `${(rem * sizeOption.scale).toFixed(3)}rem`
    }
  }

  if (lineOption?.lineHeight) {
    for (const [token] of TEXT_TOKENS) {
      style[`--text-${token}--line-height`] = String(lineOption.lineHeight)
    }
  }

  return Object.keys(style).length ? style : undefined
}
