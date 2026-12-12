import { describe, expect, it } from 'vitest'
import { ICON_MAX_BYTES, validateIconFile } from './icons'

describe('validateIconFile', () => {
  it('требует файл', () => {
    expect(validateIconFile(null)).toBe('Выберите файл')
  })

  it('разрешает PNG, JPEG и WebP', () => {
    for (const type of ['image/png', 'image/jpeg', 'image/webp']) {
      expect(validateIconFile({ type, size: 1024 })).toBe('')
    }
  })

  it('запрещает другие типы', () => {
    expect(validateIconFile({ type: 'image/gif', size: 1024 })).toBe(
      'Поддерживаются PNG, JPEG и WebP',
    )
  })

  it('ограничивает размер 5 МБ', () => {
    expect(validateIconFile({ type: 'image/png', size: ICON_MAX_BYTES + 1 })).toBe(
      'Файл больше 5 МБ',
    )
    expect(validateIconFile({ type: 'image/png', size: ICON_MAX_BYTES })).toBe('')
  })
})
