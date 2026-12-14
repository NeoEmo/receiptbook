import { describe, expect, it } from 'vitest'
import {
  DRAFT_MAX_FILE_BYTES,
  daysLeft,
  formatFileSize,
  validateDraftScreenshot,
} from './drafts'

describe('validateDraftScreenshot', () => {
  it('разрешает PNG, JPEG и WebP до 7 МБ', () => {
    expect(validateDraftScreenshot({ type: 'image/png', size: 1024 })).toBe('')
    expect(validateDraftScreenshot({ type: 'image/webp', size: DRAFT_MAX_FILE_BYTES })).toBe('')
  })

  it('запрещает другие типы и большой размер', () => {
    expect(validateDraftScreenshot({ type: 'image/gif', size: 100 })).toBe(
      'Поддерживаются PNG, JPEG и WebP',
    )
    expect(validateDraftScreenshot({ type: 'image/png', size: DRAFT_MAX_FILE_BYTES + 1 })).toBe(
      'Файл больше 7 МБ',
    )
  })

  it('требует файл', () => {
    expect(validateDraftScreenshot(null)).toBe('Выберите файл')
  })
})

describe('daysLeft', () => {
  const now = new Date(2026, 11, 14, 12, 0, 0).getTime()

  it('считает оставшиеся дни с округлением вверх', () => {
    expect(daysLeft('2026-12-15T12:00:00', now)).toBe(1)
    expect(daysLeft('2026-12-14T13:00:00', now)).toBe(1)
    expect(daysLeft('2027-01-14T12:00:00', now)).toBe(31)
  })

  it('не уходит в минус и терпит пустое значение', () => {
    expect(daysLeft('2026-12-01T12:00:00', now)).toBe(0)
    expect(daysLeft(null, now)).toBeNull()
    expect(daysLeft('не дата', now)).toBeNull()
  })
})

describe('formatFileSize', () => {
  it('переводит байты в КБ и МБ', () => {
    expect(formatFileSize(512)).toBe('512 Б')
    expect(formatFileSize(2048)).toBe('2 КБ')
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2,0 МБ')
  })

  it('не падает на мусоре', () => {
    expect(formatFileSize(Number.NaN)).toBe('—')
  })
})
