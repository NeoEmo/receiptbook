// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import {
  STYLE_PINE,
  STYLE_STORAGE_KEY,
  isThemeStyle,
  persistStyle,
  readStoredStyle,
} from './themeSlice'

describe('стили оформления', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('знает четыре темы', () => {
    for (const style of ['paper', 'classic', 'sage', 'pine']) {
      expect(isThemeStyle(style)).toBe(true)
    }

    expect(isThemeStyle('forest')).toBe(false)
    expect(isThemeStyle(null)).toBe(false)
  })

  it('сохраняет и читает «Хвойный лес»', () => {
    persistStyle(STYLE_PINE)

    expect(window.localStorage.getItem(STYLE_STORAGE_KEY)).toBe('pine')
    expect(readStoredStyle()).toBe('pine')
  })

  it('игнорирует неизвестный сохранённый стиль', () => {
    window.localStorage.setItem(STYLE_STORAGE_KEY, 'forest')

    expect(readStoredStyle()).toBeNull()
  })
})
