// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import {
  FONTS_STORAGE_KEY,
  defaultFontSettings,
  fontStack,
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

    expect(readFontSettings()).toEqual({ global: 'default', book: { 1: 'serif' }, recipe: {} })

    window.localStorage.setItem(FONTS_STORAGE_KEY, '{oops')

    expect(readFontSettings()).toEqual(defaultFontSettings())
  })
})
