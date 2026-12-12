import { describe, expect, it } from 'vitest'
import { getRetryAfterSeconds, isRateLimitError } from './rateLimit'

function withHeader(value) {
  return {
    status: 429,
    data: { message: 'Too many requests, try again later' },
    meta: { response: { headers: new Headers({ 'Retry-After': value }) } },
  }
}

describe('getRetryAfterSeconds', () => {
  it('читает Retry-After из ответа', () => {
    expect(getRetryAfterSeconds(withHeader('42'))).toBe(42)
  })

  it('игнорирует пустой и нечисловой заголовок', () => {
    expect(getRetryAfterSeconds(withHeader(''))).toBe(60)
    expect(getRetryAfterSeconds(withHeader('soon'))).toBe(60)
  })

  it('не возвращает отрицательное или нулевое значение', () => {
    expect(getRetryAfterSeconds(withHeader('0'), 30)).toBe(30)
    expect(getRetryAfterSeconds(withHeader('-5'), 30)).toBe(30)
  })

  it('падает обратно на fallback без meta', () => {
    expect(getRetryAfterSeconds({ status: 429 }, 15)).toBe(15)
    expect(getRetryAfterSeconds(null, 15)).toBe(15)
  })
})

describe('isRateLimitError', () => {
  it('узнаёт 429 и не путает с другими статусами', () => {
    expect(isRateLimitError({ status: 429 })).toBe(true)
    expect(isRateLimitError({ status: 403 })).toBe(false)
    expect(isRateLimitError(null)).toBe(false)
  })
})
