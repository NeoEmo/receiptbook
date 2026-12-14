import { createSlice } from '@reduxjs/toolkit'

export const THEME_STORAGE_KEY = 'receiptbook-theme'
export const STYLE_STORAGE_KEY = 'receiptbook-style'

export const STYLE_PAPER = 'paper'
export const STYLE_CLASSIC = 'classic'
export const STYLE_SAGE = 'sage'
export const STYLE_PINE = 'pine'
export const DEFAULT_STYLE = STYLE_CLASSIC

/**
 * @param {unknown} value
 * @returns {boolean}
 */
export function isThemeStyle(value) {
  return (
    value === STYLE_PAPER ||
    value === STYLE_CLASSIC ||
    value === STYLE_SAGE ||
    value === STYLE_PINE
  )
}

export function readStoredTheme() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    return stored === 'dark' || stored === 'light' ? stored : null
  } catch {
    return null
  }
}

/**
 * Сохранённый стиль оформления или `null`, если пользователь ещё не выбирал.
 * @returns {'paper'|'classic'|'sage'|'pine'|null}
 */
export function readStoredStyle() {
  try {
    const stored = localStorage.getItem(STYLE_STORAGE_KEY)
    return isThemeStyle(stored) ? stored : null
  } catch {
    return null
  }
}

/**
 * @param {'paper'|'classic'|'sage'|'pine'} style
 */
export function persistStyle(style) {
  if (!isThemeStyle(style)) {
    return
  }

  try {
    localStorage.setItem(STYLE_STORAGE_KEY, style)
  } catch {
    /* приватный режим — стиль просто не сохранится */
  }
}

function readSystemTheme() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light'
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const themeSlice = createSlice({
  name: 'theme',
  initialState: {
    mode: readStoredTheme() ?? readSystemTheme(),
    style: readStoredStyle() ?? DEFAULT_STYLE,
  },
  reducers: {
    setTheme(state, action) {
      state.mode = action.payload === 'dark' ? 'dark' : 'light'
    },
    toggleTheme(state) {
      state.mode = state.mode === 'dark' ? 'light' : 'dark'
    },
    setStyle(state, action) {
      state.style = isThemeStyle(action.payload) ? action.payload : DEFAULT_STYLE
    },
  },
})

export const { setTheme, toggleTheme, setStyle } = themeSlice.actions
export const selectTheme = (state) => state.theme.mode
export const selectStyle = (state) => state.theme.style

export default themeSlice.reducer
