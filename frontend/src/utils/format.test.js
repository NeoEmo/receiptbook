import { describe, expect, it } from 'vitest'
import { formatDateTime, formatInstant } from './format'

describe('formatDateTime', () => {
  it('форматирует дату с пробелом', () => {
    expect(formatDateTime('2026-12-12 23:39:17')).toBe('12.12.2026 23:39')
  })

  it('понимает ISO-строку с T и микросекундами', () => {
    expect(formatDateTime('2026-12-12T23:39:17.813994')).toBe('12.12.2026 23:39')
  })

  it('не ломается на пустом значении', () => {
    expect(formatDateTime(null)).toBe('—')
    expect(formatDateTime('')).toBe('—')
  })
})

describe('formatInstant', () => {
  it('форматирует момент времени в местном поясе', () => {
    // сам час зависит от пояса машины, проверяем маску
    expect(formatInstant('2026-12-12T20:05:00Z')).toMatch(/^\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}$/)
  })

  it('возвращает заглушку для пустого значения', () => {
    expect(formatInstant(null)).toBe('—')
    expect(formatInstant('')).toBe('—')
  })

  it('не падает на некорректной строке', () => {
    expect(formatInstant('не дата')).toBe('не дата')
  })
})
