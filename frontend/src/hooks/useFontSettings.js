import { useCallback, useEffect, useState } from 'react'
import {
  FONTS_STORAGE_KEY,
  readFontSettings,
  resolveFont,
  withEntityFont,
  withGlobalFont,
  writeFontSettings,
} from '../utils/appearance'

/**
 * Личные настройки шрифта: общий для книг/рецептов и переопределения по id.
 * Хранятся в localStorage, синхронизируются между вкладками через `storage`.
 * @returns {{settings: object, fontFor: Function, setGlobalFont: Function, setEntityFont: Function}}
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

  const fontFor = useCallback(
    (kind, id, serverFont = 'default') => resolveFont(settings, kind, id, serverFont),
    [settings],
  )

  return { settings, fontFor, setGlobalFont, setEntityFont }
}
