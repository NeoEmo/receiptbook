import { describe, expect, it } from 'vitest'
import { formatDateTime } from './format'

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
