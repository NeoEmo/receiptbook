import { describe, expect, it } from 'vitest'
import {
  canManageReview,
  formatRating,
  isOwnReview,
  ratingLabel,
  ratingPercent,
} from './reviews'

describe('formatRating', () => {
  it('показывает целые и дробные оценки по-русски', () => {
    expect(formatRating(4)).toBe('4')
    expect(formatRating(4.5)).toBe('4,5')
    expect(formatRating(4.25)).toBe('4,25')
  })

  it('заменяет пустое значение прочерком', () => {
    expect(formatRating(null)).toBe('—')
    expect(formatRating(undefined)).toBe('—')
  })
})

describe('ratingPercent', () => {
  it('переводит оценку в ширину заливки', () => {
    expect(ratingPercent(0)).toBe(0)
    expect(ratingPercent(2.5)).toBe(50)
    expect(ratingPercent(5)).toBe(100)
  })

  it('не выходит за границы', () => {
    expect(ratingPercent(-2)).toBe(0)
    expect(ratingPercent(7)).toBe(100)
  })
})

describe('isOwnReview', () => {
  it('сравнивает автора отзыва с пользователем', () => {
    expect(isOwnReview({ authorId: 5 }, { id: 5 })).toBe(true)
    expect(isOwnReview({ authorId: 5 }, { id: 6 })).toBe(false)
    expect(isOwnReview({ authorId: 5 }, null)).toBe(false)
  })
})

describe('canManageReview', () => {
  it('разрешает удалять свой отзыв', () => {
    expect(canManageReview({ authorId: 5 }, { id: 5, role: 'USER' })).toBe(true)
  })

  it('разрешает админу удалять чужой отзыв', () => {
    expect(canManageReview({ authorId: 5 }, { id: 7, role: 'ADMIN' })).toBe(true)
  })

  it('запрещает трогать чужой отзыв обычному пользователю', () => {
    expect(canManageReview({ authorId: 5 }, { id: 7, role: 'USER' })).toBe(false)
    expect(canManageReview(null, { id: 7, role: 'ADMIN' })).toBe(false)
  })
})

describe('ratingLabel', () => {
  it('собирает подпись для скринридера', () => {
    expect(ratingLabel(4.5)).toBe('Оценка 4,5 из 5')
  })
})
