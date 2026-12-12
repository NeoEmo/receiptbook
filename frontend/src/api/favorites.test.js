import { configureStore } from '@reduxjs/toolkit'
import { describe, expect, it, vi } from 'vitest'
import authReducer, { markAnonymous } from '../features/auth/authSlice'

// fetchBaseQuery запоминает fetch при создании baseApi, поэтому подменяем его
// до импорта слайсов и дальше меняем только обработчик.
// Node требует абсолютный URL в Request, а приложение использует относительный /api.
let handler = null
const NativeRequest = globalThis.Request

vi.stubGlobal('Request', class extends NativeRequest {
  constructor(input, init) {
    super(typeof input === 'string' ? new URL(input, 'http://localhost') : input, init)
  }
})
vi.stubGlobal('fetch', (...args) => handler(...args))

const { baseApi } = await import('./baseApi')
const { favoritesApi } = await import('./favoritesApi')
await import('./booksApi')

function createStore() {
  const store = configureStore({
    reducer: {
      auth: authReducer,
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
  })

  store.dispatch(markAnonymous())

  return store
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function readBookFavorites(store, id) {
  return baseApi.endpoints.getBook.select(id)(store.getState()).data?.favorite
}

describe('оптимистичное избранное', () => {
  it('ставит сердечко до ответа сервера', async () => {
    const store = createStore()
    let serverFavorite = false
    let resolveRequest

    handler = (request) => {
      if (String(request.url).endsWith('/favorite')) {
        return new Promise((resolve) => {
          resolveRequest = () => {
            serverFavorite = true
            resolve(jsonResponse({ id: 1, favorite: true }))
          }
        })
      }

      return Promise.resolve(jsonResponse({ id: 1, favorite: serverFavorite }))
    }

    // подписка нужна, чтобы инвалидация не выбросила книгу из кэша
    const subscription = store.dispatch(baseApi.endpoints.getBook.initiate(1))
    await subscription

    const request = store.dispatch(favoritesApi.endpoints.favoriteBook.initiate({ id: 1 }))

    expect(readBookFavorites(store, 1)).toBe(true)
    await vi.waitFor(() => expect(resolveRequest).toBeTypeOf('function'))

    resolveRequest()
    await request

    expect(readBookFavorites(store, 1)).toBe(true)
    subscription.unsubscribe()
  })

  it('откатывает сердечко, если сервер ответил ошибкой', async () => {
    const store = createStore()

    handler = (request) => {
      if (String(request.url).endsWith('/favorite')) {
        return Promise.resolve(jsonResponse({ message: 'Internal server error' }, 500))
      }

      return Promise.resolve(jsonResponse({ id: 1, favorite: true }))
    }

    const subscription = store.dispatch(baseApi.endpoints.getBook.initiate(1))
    await subscription

    const request = store.dispatch(favoritesApi.endpoints.unfavoriteBook.initiate({ id: 1 }))

    expect(readBookFavorites(store, 1)).toBe(false)

    await expect(request.unwrap()).rejects.toBeTruthy()

    expect(readBookFavorites(store, 1)).toBe(true)
    subscription.unsubscribe()
  })
})
