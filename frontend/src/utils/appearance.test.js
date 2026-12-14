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
    expect(resolveFont(defaultFontSettings(), 'book', 1, 'serif')).toBe('serif')
    expect(resolveFont(defaultFontSettings(), 'recipe', 2, 'mono')).toBe('mono')

    const personal = { global: 'serif', book: { 1: 'default' }, recipe: {} }
    expect(resolveFont(personal, 'book', 1, 'mono')).toBe('default')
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
    expect(fontFromApi('SERIF')).toBe('serif')
    expect(fontFromApi(undefined)).toBe('default')
    expect(fontToApi('mono')).toBe('MONO')
    expect(fontToApi('literata')).toBe('DEFAULT')
    expect(fontToApi('nope')).toBe('DEFAULT')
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
      withGlobalFont(defaultFontSettings(), 'serif'),
      'recipe',
      7,
      'mono',
    )

    writeFontSettings(settings)

    expect(readFontSettings()).toMatchObject({
      global: 'serif',
      book: {},
      recipe: { 7: 'mono' },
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
      book: { 1: 'serif' },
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
