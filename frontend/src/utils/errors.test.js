import { describe, expect, it } from 'vitest'
import { getApiErrorMessage, getFieldErrors, isEmailNotVerified } from './errors'

describe('getApiErrorMessage', () => {
  it('возвращает пустую строку без ошибки', () => {
    expect(getApiErrorMessage(null)).toBe('')
  })

  it('объясняет недоступность сервера', () => {
    expect(getApiErrorMessage({ status: 'FETCH_ERROR' })).toContain('Сервер недоступен')
  })

  it('переводит известные сообщения сервера', () => {
    expect(
      getApiErrorMessage({ status: 403, data: { message: 'Current password is incorrect' } }),
    ).toBe('Текущий пароль неверен')
  })

  it('переводит динамические сообщения про ненайденную запись', () => {
    expect(getApiErrorMessage({ status: 404, data: { message: 'Book with id 5 not found' } })).toBe(
      'Книга не найдена',
    )
  })

  it('разбирает details, пришедшие строкой, и переводит поля', () => {
    const message = getApiErrorMessage({
      status: 400,
      data: {
        message: 'Invalid request data',
        details: '[email: must be a well-formed email address, password: size must be between 8 and 72]',
      },
    })

    expect(message).toBe('Email: некорректный email; Пароль: длина должна быть от 8 до 72 символов')
  })

  it('понимает details массивом', () => {
    expect(
      getApiErrorMessage({
        status: 400,
        data: { details: ['title: must not be blank'] },
      }),
    ).toBe('Название: не может быть пустым')
  })

  it('падает обратно на текст по статусу', () => {
    expect(getApiErrorMessage({ status: 409, data: {} })).toContain('Конфликт данных')
  })

  it('неизвестное сообщение сервера показывает как есть', () => {
    expect(getApiErrorMessage({ status: 400, data: { message: 'Something specific' } })).toBe(
      'Something specific',
    )
  })

  it('объясняет неподтверждённый email и лимиты', () => {
    expect(
      getApiErrorMessage({ status: 403, data: { message: 'Email is not verified' } }),
    ).toContain('Email не подтверждён')

    expect(
      getApiErrorMessage({ status: 400, data: { message: 'Invalid or expired verification token' } }),
    ).toContain('Ссылка подтверждения')

    expect(
      getApiErrorMessage({ status: 429, data: { message: 'Too many requests, try again later' } }),
    ).toContain('Слишком много попыток')
  })

  it('переводит ошибки Google-входа', () => {
    expect(
      getApiErrorMessage({ status: 503, data: { message: 'Google login is not configured' } }),
    ).toContain('не настроен')
    expect(
      getApiErrorMessage({ status: 401, data: { message: 'Invalid Google token' } }),
    ).toContain('Google не подтвердил вход')
  })

  it('переводит ошибки отзывов и оценок', () => {
    expect(
      getApiErrorMessage({ status: 409, data: { message: 'Review already exists' } }),
    ).toContain('Вы уже оставили отзыв')

    expect(
      getApiErrorMessage({ status: 400, data: { message: 'Rating must be a multiple of 0.5' } }),
    ).toBe('Оценка должна быть кратна 0,5')

    expect(
      getApiErrorMessage({ status: 400, data: { message: 'Book author cannot review own book' } }),
    ).toBe('Автор не может оценивать свою книгу')
  })
})

describe('isEmailNotVerified', () => {
  it('узнаёт 403 про неподтверждённый email', () => {
    expect(
      isEmailNotVerified({ status: 403, data: { message: 'Email is not verified' } }),
    ).toBe(true)
    expect(
      isEmailNotVerified({ status: 403, data: { message: 'Email is not verified yet' } }),
    ).toBe(true)
  })

  it('не срабатывает на другие ошибки', () => {
    expect(isEmailNotVerified({ status: 403, data: { message: 'Access denied' } })).toBe(false)
    expect(isEmailNotVerified({ status: 401, data: { message: 'Email is not verified' } })).toBe(false)
    expect(isEmailNotVerified(null)).toBe(false)
  })
})

describe('getFieldErrors', () => {
  it('возвращает карту серверных ошибок по полям', () => {
    const error = {
      status: 400,
      data: {
        message: 'Invalid request data',
        fieldErrors: {
          portions: 'Порции — целое число от 1',
          'ingredients[0].amount': 'Ingredient amount must be positive',
        },
      },
    }

    expect(getFieldErrors(error)).toEqual({
      portions: 'Порции — целое число от 1',
      'ingredients[0].amount': 'Ingredient amount must be positive',
    })
  })

  it('возвращает null, если fieldErrors нет', () => {
    expect(getFieldErrors({ status: 400, data: { message: 'x' } })).toBeNull()
    expect(getFieldErrors(null)).toBeNull()
    expect(getFieldErrors({ status: 500, data: 'oops' })).toBeNull()
  })

  it('отбрасывает пустые сообщения', () => {
    expect(getFieldErrors({ status: 400, data: { fieldErrors: { title: '   ' } } })).toBeNull()
  })
})
