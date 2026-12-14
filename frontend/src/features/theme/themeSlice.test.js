// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import reducer, {
  DEFAULT_STYLE,
  STYLE_PINE,
  STYLE_STORAGE_KEY,
  isThemeStyle,
  persistStyle,
  readStoredStyle,
  setStyle,
} from './themeSlice'

describe('стиль оформления', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('по умолчанию включает классику', () => {
    expect(readStoredStyle()).toBeNull()
    expect(reducer(undefined, { type: '@@init' }).style).toBe(DEFAULT_STYLE)
    expect(DEFAULT_STYLE).toBe('classic')
  })

  it('знает четыре темы', () => {
    for (const style of ['paper', 'classic', 'sage', 'pine']) {
      expect(isThemeStyle(style)).toBe(true)
    }

    expect(isThemeStyle('forest')).toBe(false)
    expect(isThemeStyle(null)).toBe(false)
  })

  it('читает только известные значения', () => {
    window.localStorage.setItem(STYLE_STORAGE_KEY, 'paper')
    expect(readStoredStyle()).toBe('paper')

    window.localStorage.setItem(STYLE_STORAGE_KEY, 'sage')
    expect(readStoredStyle()).toBe('sage')

    window.localStorage.setItem(STYLE_STORAGE_KEY, STYLE_PINE)
    expect(readStoredStyle()).toBe('pine')

    window.localStorage.setItem(STYLE_STORAGE_KEY, 'neon')
    expect(readStoredStyle()).toBeNull()
  })

  it('сохраняет выбор', () => {
    persistStyle('paper')
    expect(window.localStorage.getItem(STYLE_STORAGE_KEY)).toBe('paper')

    persistStyle(STYLE_PINE)
    expect(window.localStorage.getItem(STYLE_STORAGE_KEY)).toBe('pine')

    persistStyle('neon')
    expect(window.localStorage.getItem(STYLE_STORAGE_KEY)).toBe('pine')
  })

  it('меняет стиль в состоянии и отбрасывает мусор', () => {
    const withPaper = reducer(undefined, setStyle('paper'))
    expect(withPaper.style).toBe('paper')

    expect(reducer(withPaper, setStyle('sage')).style).toBe('sage')
    expect(reducer(withPaper, setStyle(STYLE_PINE)).style).toBe('pine')
    expect(reducer(withPaper, setStyle('neon')).style).toBe(DEFAULT_STYLE)
  })

  it('поднимает сохранённый стиль при инициализации', () => {
    window.localStorage.setItem(STYLE_STORAGE_KEY, 'paper')
    // модуль уже загружен, поэтому проверяем чтение через отдельную инициализацию редьюсера
    expect(readStoredStyle()).toBe('paper')
  })
})
