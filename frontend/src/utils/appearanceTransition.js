import { flushSync } from 'react-dom'

const TRANSITION_CLASS = 'appearance-transition'
const FALLBACK_MS = 260

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Мягко применяет смену темы/стиля.
 *
 * В Chromium используется View Transitions (короткий cross-fade), в остальных
 * браузерах — временный CSS-класс с плавными переходами только цветов.
 * При `prefers-reduced-motion` изменения применяются мгновенно.
 *
 * @param {() => void} update изменение состояния/разметки
 */
export function runAppearanceTransition(update) {
  if (typeof document === 'undefined' || prefersReducedMotion()) {
    update()
    return
  }

  if (typeof document.startViewTransition === 'function') {
    document.startViewTransition(() => {
      flushSync(update)
    })
    return
  }

  const root = document.documentElement
  root.classList.add(TRANSITION_CLASS)
  update()
  window.setTimeout(() => root.classList.remove(TRANSITION_CLASS), FALLBACK_MS)
}
