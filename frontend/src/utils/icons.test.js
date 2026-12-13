import { describe, expect, it } from 'vitest'
import { ICON_MAX_BYTES, isPublicIconUrl, validateIconFile } from './icons'

describe('isPublicIconUrl', () => {
  it('узнаёт новые публичные URL', () => {
    expect(isPublicIconUrl('/api/files/9f0c2d1e-aaaa-bbbb-cccc-1234567890ab.png')).toBe(true)
    expect(isPublicIconUrl('http://localhost:8080/api/files/abc.webp')).toBe(true)
  })

  it('старые URL и пустые значения не считает публичными', () => {
    expect(isPublicIconUrl('/api/books/5/icon')).toBe(false)
    expect(isPublicIconUrl('/api/recipes/5/icon')).toBe(false)
    expect(isPublicIconUrl(null)).toBe(false)
  })
})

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
