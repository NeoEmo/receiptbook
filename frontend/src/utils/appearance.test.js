// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import {
  FONTS_STORAGE_KEY,
  contentTypographyStyle,
  defaultFontSettings,
  fontFromApi,
  fontStack,
  fontToApi,
  isValidFont,
  readFontSettings,
  resolveFont,
  serverFontOptions,
  withEntityFont,
  withGlobalFont,
  withLineHeight,
  withReadingSize,
  writeFontSettings,
} from './appearance'
import { catalogByCategory, fontCatalog, getCatalogFont } from './fontCatalog'

describe('шрифты', () => {
  it('знает допустимые значения', () => {
    expect(isValidFont('default')).toBe(true)
    expect(isValidFont('serif')).toBe(true)
    expect(isValidFont('mono')).toBe(true)
    expect(isValidFont('literata')).toBe(true)
    expect(isValidFont('comic')).toBe(false)
    expect(isValidFont(null)).toBe(false)
  })

  it('возвращает CSS-стек только для альтернатив', () => {
    expect(fontStack('default')).toBeNull()
    expect(fontStack('serif')).toContain('Cambria')
    expect(fontStack('mono')).toContain('monospace')
    expect(fontStack('literata')).toContain('Literata Variable')
    expect(fontStack('nope')).toBeNull()
  })

  it('переопределение важнее общего шрифта', () => {
    const settings = { global: 'serif', book: { 5: 'mono' }, recipe: {} }

    expect(resolveFont(settings, 'book', 5)).toBe('mono')
    expect(resolveFont(settings, 'book', '6')).toBe('serif')
    expect(resolveFont(settings, 'recipe', 1)).toBe('serif')
    expect(resolveFont(defaultFontSettings(), 'book', 1)).toBe('default')
  })

  it('по умолчанию берёт шрифт книги с сервера', () => {
    expect(resolveFont(defaultFontSettings(), 'book', 1, 'literata')).toBe('literata')
    expect(resolveFont(defaultFontSettings(), 'recipe', 2, 'jetbrains-mono')).toBe('jetbrains-mono')

    const personal = { global: 'literata', book: { 1: 'default' }, recipe: {} }
    expect(resolveFont(personal, 'book', 1, 'caveat')).toBe('default')
  })

  it('переопределение «как у книги» важнее общей настройки', () => {
    const settings = withEntityFont({ global: 'literata', book: {}, recipe: {} }, 'book', 9, 'server')

    expect(settings.book['9']).toBe('server')
    expect(resolveFont(settings, 'book', 9, 'mono')).toBe('mono')
  })

  it('мигрирует старое значение default в «как у книги»', () => {
    window.localStorage.setItem(
      FONTS_STORAGE_KEY,
      JSON.stringify({ global: 'default', book: {}, recipe: {} }),
    )

    expect(readFontSettings().global).toBe('server')
  })

  it('переводит fontFamily из API и обратно', () => {
    expect(fontFromApi('LITERATA')).toBe('literata')
    expect(fontFromApi('JETBRAINS_MONO')).toBe('jetbrains-mono')
    expect(fontFromApi('SOURCE_SERIF_4')).toBe('source-serif-4')
    expect(fontFromApi('DEFAULT')).toBe('default')
    expect(fontFromApi(undefined)).toBe('default')

    // старые значения из старых DTO и локальных настроек
    expect(fontFromApi('SERIF')).toBe('literata')
    expect(fontFromApi('MONO')).toBe('jetbrains-mono')

    expect(fontToApi('literata')).toBe('LITERATA')
    expect(fontToApi('jetbrains-mono')).toBe('JETBRAINS_MONO')
    expect(fontToApi('source-serif-4')).toBe('SOURCE_SERIF_4')
    expect(fontToApi('default')).toBe('DEFAULT')
    expect(fontToApi('serif')).toBe('LITERATA')
    expect(fontToApi('mono')).toBe('JETBRAINS_MONO')
    expect(fontToApi('nope')).toBe('NOPE')
  })

  it('строит варианты шрифтов из серверного каталога', () => {
    const options = serverFontOptions(['DEFAULT', 'LITERATA', 'CUSTOM_FONT'])

    expect(options.map((option) => option.value)).toEqual(['default', 'literata', 'custom-font'])
    expect(options[1].label).toBe('Literata')
    expect(options[2].label).toBe('Custom Font')
  })

  it('без конфига отдаёт весь локальный каталог', () => {
    const options = serverFontOptions()

    expect(options).toHaveLength(fontCatalog.length + 1)
    expect(options[0].value).toBe('default')
  })
})

describe('каталог шрифтов', () => {
  it('все шрифты имеют id, подпись, категорию и стек', () => {
    expect(fontCatalog.length).toBeGreaterThanOrEqual(10)

    for (const font of fontCatalog) {
      expect(font.id).toBeTruthy()
      expect(font.label).toBeTruthy()
      expect(font.stack).toBeTruthy()
    }
  })

  it('группирует шрифты по категориям без пустых групп', () => {
    const groups = catalogByCategory()

    expect(groups.map((group) => group.key)).toEqual(['sans', 'serif', 'mono', 'hand'])
    expect(groups.every((group) => group.fonts.length > 0)).toBe(true)
  })

  it('находит шрифт по id', () => {
    expect(getCatalogFont('caveat')?.label).toBe('Caveat')
    expect(getCatalogFont('comic')).toBeNull()
  })
})

describe('настройки шрифтов', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('хранит и читает выбор', () => {
    const settings = withEntityFont(
      withGlobalFont(defaultFontSettings(), 'literata'),
      'recipe',
      7,
      'caveat',
    )

    writeFontSettings(settings)

    expect(readFontSettings()).toMatchObject({
      global: 'literata',
      book: {},
      recipe: { 7: 'caveat' },
    })
  })

  it('мигрирует старые локальные serif/mono в шрифты каталога', () => {
    window.localStorage.setItem(
      FONTS_STORAGE_KEY,
      JSON.stringify({
        global: 'serif',
        book: { 1: 'mono' },
        recipe: { 2: 'serif' },
      }),
    )

    expect(readFontSettings()).toMatchObject({
      global: 'literata',
      book: { 1: 'jetbrains-mono' },
      recipe: { 2: 'literata' },
    })
  })

  it('хранит размер и интерлиньяж', () => {
    const settings = withLineHeight(
      withReadingSize(withGlobalFont(defaultFontSettings(), 'literata'), 'lg'),
      'loose',
    )

    writeFontSettings(settings)

    expect(readFontSettings()).toMatchObject({
      global: 'literata',
      size: 'lg',
      lineHeight: 'loose',
    })
  })

  it('снимает переопределение через inherit', () => {
    const settings = withEntityFont({ global: 'default', book: { 3: 'mono' }, recipe: {} }, 'book', 3, 'inherit')

    expect(settings.book).toEqual({})
  })

  it('игнорирует неизвестные значения и битый JSON', () => {
    window.localStorage.setItem(
      FONTS_STORAGE_KEY,
      JSON.stringify({
        global: 'comic',
        size: 'huge',
        lineHeight: 'chaotic',
        book: { 1: 'serif', 2: 'nope' },
        recipe: 'x',
      }),
    )

    expect(readFontSettings()).toMatchObject({
      global: 'server',
      size: 'md',
      lineHeight: 'normal',
      book: { 1: 'literata' },
      recipe: {},
    })

    window.localStorage.setItem(FONTS_STORAGE_KEY, '{oops')

    expect(readFontSettings()).toEqual(defaultFontSettings())
  })
})

describe('типографика содержимого', () => {
  it('возвращает undefined без переопределений', () => {
    expect(contentTypographyStyle('default')).toBeUndefined()
  })

  it('ставит шрифт, размер и интерлиньяж', () => {
    const style = contentTypographyStyle('literata', 'lg', 'loose')

    expect(style.fontFamily).toContain('Literata Variable')
    expect(style['--text-base']).toBe('1.100rem')
    expect(style['--text-sm']).toBe('0.963rem')
    expect(style['--text-base--line-height']).toBe('1.75')
  })
})
