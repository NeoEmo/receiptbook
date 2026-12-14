/**
 * Курируемый каталог шрифтов для личного чтения.
 * Все шрифты — Google Fonts, подключены локально через Fontsource.
 */

export const fontCategories = [
  { key: 'sans', label: 'Без засечек' },
  { key: 'serif', label: 'С засечками' },
  { key: 'mono', label: 'Моноширинные' },
  { key: 'hand', label: 'Рукописные' },
]

export const fontCatalog = [
  {
    id: 'inter',
    label: 'Inter',
    category: 'sans',
    stack: '"Inter Variable", Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
    hint: 'Нейтральный интерфейсный',
  },
  {
    id: 'manrope',
    label: 'Manrope',
    category: 'sans',
    stack: '"Manrope Variable", Manrope, system-ui, -apple-system, "Segoe UI", sans-serif',
    hint: 'Геометрический, мягкий',
  },
  {
    id: 'golos-text',
    label: 'Golos Text',
    category: 'sans',
    stack: '"Golos Text Variable", "Golos Text", system-ui, -apple-system, "Segoe UI", sans-serif',
    hint: 'Создан для кириллицы',
  },
  {
    id: 'literata',
    label: 'Literata',
    category: 'serif',
    stack: '"Literata Variable", Literata, Cambria, Georgia, serif',
    hint: 'Книжный, для длинного чтения',
  },
  {
    id: 'lora',
    label: 'Lora',
    category: 'serif',
    stack: '"Lora Variable", Lora, Cambria, Georgia, serif',
    hint: 'Тёплый книжный',
  },
  {
    id: 'pt-serif',
    label: 'PT Serif',
    category: 'serif',
    stack: '"PT Serif", Cambria, Georgia, serif',
    hint: 'Классическая кириллица',
  },
  {
    id: 'source-serif-4',
    label: 'Source Serif 4',
    category: 'serif',
    stack: '"Source Serif 4 Variable", "Source Serif 4", Cambria, Georgia, serif',
    hint: 'Современный текстовый',
  },
  {
    id: 'jetbrains-mono',
    label: 'JetBrains Mono',
    category: 'mono',
    stack: '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, "Courier New", monospace',
    hint: 'Технический, с кириллицей',
  },
  {
    id: 'caveat',
    label: 'Caveat',
    category: 'hand',
    stack: '"Caveat Variable", Caveat, "Segoe Print", cursive',
    hint: 'Рукописный, для заметок',
  },
  {
    id: 'neucha',
    label: 'Neucha',
    category: 'hand',
    stack: 'Neucha, "Caveat Variable", "Segoe Print", cursive',
    hint: 'Рукописный кириллический',
  },
]

const catalogById = Object.fromEntries(fontCatalog.map((font) => [font.id, font]))

/**
 * @param {string|null|undefined} id
 * @returns {{id: string, label: string, category: string, stack: string, hint: string}|null}
 */
export function getCatalogFont(id) {
  return catalogById[id] ?? null
}

/**
 * Шрифты по категориям для пикера.
 * @returns {Array<{key: string, label: string, fonts: Array<object>}>}
 */
export function catalogByCategory() {
  return fontCategories.map((category) => ({
    ...category,
    fonts: fontCatalog.filter((font) => font.category === category.key),
  }))
}

/**
 * Старые серверные идентификаторы: миграция V16 перевела их в шрифты каталога.
 * Оставляем для старых локальных настроек и закэшированных DTO.
 */
const LEGACY_API_FONTS = {
  SERIF: 'literata',
  MONO: 'jetbrains-mono',
}

/**
 * Идентификатор каталога → значение `fontFamily` в API.
 * @param {string|null|undefined} id
 * @returns {string}
 */
export function toApiFontId(id) {
  if (!id || id === 'default') {
    return 'DEFAULT'
  }

  return String(id).trim().toUpperCase().replace(/-/g, '_')
}

/**
 * `fontFamily` из API → идентификатор каталога.
 * Неизвестный шрифт становится `default`.
 * @param {string|null|undefined} value
 * @returns {string}
 */
export function fontKeyFromApi(value) {
  const api = String(value ?? '').trim().toUpperCase()

  if (!api || api === 'DEFAULT') {
    return 'default'
  }

  if (LEGACY_API_FONTS[api]) {
    return LEGACY_API_FONTS[api]
  }

  const font = fontCatalog.find((item) => toApiFontId(item.id) === api)

  return font ? font.id : 'default'
}

/**
 * Человекочитаемое название серверного шрифта, которого нет в локальном каталоге.
 * @param {string} value идентификатор из API
 * @returns {string}
 */
export function apiFontLabel(value) {
  const font = getCatalogFont(fontKeyFromApi(value))

  if (font) {
    return font.label
  }

  return String(value ?? '')
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

/** Все идентификаторы, которые знает локальный каталог, в формате API. */
export const fallbackServerFontIds = ['DEFAULT', ...fontCatalog.map((font) => toApiFontId(font.id))]

