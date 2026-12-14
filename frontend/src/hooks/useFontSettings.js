import { useCallback, useEffect, useState } from 'react'
import {
  FONTS_STORAGE_KEY,
  readFontSettings,
  resolveFont,
  withEntityFont,
  withGlobalFont,
  withLineHeight,
  withReadingSize,
  writeFontSettings,
} from '../utils/appearance'

/**
 * Личные настройки шрифта: общий для книг/рецептов, размер, интерлиньяж
 * и переопределения по id. Хранятся в localStorage, синхронизируются
 * между вкладками через событие `storage`.
 * @returns {{settings: object, fontFor: Function, setGlobalFont: Function, setEntityFont: Function, setReadingSize: Function, setLineHeight: Function}}
 */
export function useFontSettings() {
  const [settings, setSettings] = useState(readFontSettings)

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === FONTS_STORAGE_KEY) {
        setSettings(readFontSettings())
      }
    }

    window.addEventListener('storage', handleStorage)

    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const persist = useCallback((next) => {
    writeFontSettings(next)
    setSettings(next)
  }, [])

  const setGlobalFont = useCallback(
    (font) => persist(withGlobalFont(readFontSettings(), font)),
    [persist],
  )

  const setEntityFont = useCallback(
    (kind, id, font) => persist(withEntityFont(readFontSettings(), kind, id, font)),
    [persist],
  )

  const setReadingSize = useCallback(
    (size) => persist(withReadingSize(readFontSettings(), size)),
    [persist],
  )

  const setLineHeight = useCallback(
    (lineHeight) => persist(withLineHeight(readFontSettings(), lineHeight)),
    [persist],
  )

  const fontFor = useCallback(
    (kind, id, serverFont = 'default') => resolveFont(settings, kind, id, serverFont),
    [settings],
  )

  return {
    settings,
    fontFor,
    setGlobalFont,
    setEntityFont,
    setReadingSize,
    setLineHeight,
  }
}
