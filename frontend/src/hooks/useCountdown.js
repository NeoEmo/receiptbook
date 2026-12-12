import { useEffect, useState } from 'react'

/**
 * Секундный обратный отсчёт для блокировки повторной отправки.
 * @returns {[number, (seconds: number) => void]} остаток секунд и запуск отсчёта
 */
export function useCountdown() {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    if (seconds <= 0) {
      return undefined
    }

    const timer = setTimeout(() => setSeconds((value) => Math.max(0, value - 1)), 1000)

    return () => clearTimeout(timer)
  }, [seconds])

  return [seconds, setSeconds]
}
