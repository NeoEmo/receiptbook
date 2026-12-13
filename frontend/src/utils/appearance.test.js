// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import {
  FONTS_STORAGE_KEY,
  defaultFontSettings,
  fontFromApi,
  fontStack,
  fontToApi,
  isValidFont,
  readFontSettings,
  resolveFont,
  withEntityFont,
  withGlobalFont,
  writeFontSettings,
} from './appearance'

describe('шрифты', () => {
  it('знает допустимые значения', () => {
    expect(isValidFont('default')).toBe(true)
    expect(isValidFont('serif')).toBe(true)
    expect(isValidFont('mono')).toBe(true)
    expect(isValidFont('comic')).toBe(false)
    expect(isValidFont(null)).toBe(false)
  })

  it('возвращает CSS-стек только для альтернатив', () => {
    expect(fontStack('default')).toBeNull()
    expect(fontStack('serif')).toContain('Cambria')
    expect(fontStack('mono')).toContain('monospace')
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
    expect(fontToApi('nope')).toBe('DEFAULT')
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

    expect(readFontSettings()).toEqual({
      global: 'serif',
      book: {},
      recipe: { 7: 'mono' },
    })
  })

  it('снимает переопределение через inherit', () => {
    const settings = withEntityFont({ global: 'default', book: { 3: 'mono' }, recipe: {} }, 'book', 3, 'inherit')

    expect(settings.book).toEqual({})
  })

  it('игнорирует неизвестные значения и битый JSON', () => {
    window.localStorage.setItem(
      FONTS_STORAGE_KEY,
      JSON.stringify({ global: 'comic', book: { 1: 'serif', 2: 'nope' }, recipe: 'x' }),
    )

    expect(readFontSettings()).toEqual({ global: 'server', book: { 1: 'serif' }, recipe: {} })

    window.localStorage.setItem(FONTS_STORAGE_KEY, '{oops')

    expect(readFontSettings()).toEqual(defaultFontSettings())
  })
})
