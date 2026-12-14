import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { endSession, setToken } from '../features/auth/authSlice'
import { refreshAccessToken, sessionReady } from '../features/auth/session'

const rawBaseQuery = fetchBaseQuery({
  baseUrl: '/api',
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.token
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
    return headers
  },
})

// На этих путях 401 — это ответ по существу (неверный пароль, нет cookie), а не истёкший access-токен
const NO_REFRESH_PATHS = ['/auth/login', '/auth/logout', '/auth/refresh', '/auth/providers']

function toRequest(args) {
  return typeof args === 'string' ? { url: args } : args
}

function isRefreshable(request) {
  return !NO_REFRESH_PATHS.some((path) => (request.url ?? '').startsWith(path))
}

function dropSession(api) {
  api.dispatch(endSession())
}

async function baseQueryWithReauth(args, api, extraOptions) {
  // первый запрос после F5 ждёт восстановления сессии, иначе приватные данные не найдены
  if (api.getState().auth.status === 'unknown') {
    await sessionReady
  }

  const result = await rawBaseQuery(args, api, extraOptions)

  if (result.error?.status !== 401) {
    return result
  }

  const request = toRequest(args)

  if (!isRefreshable(request)) {
    return result
  }

  // повторный 401 после успешного refresh означает, что сессии действительно нет
  if (request.retriedAfterRefresh) {
    dropSession(api)
    return result
  }

  const token = await refreshAccessToken()

  if (!token) {
    dropSession(api)
    return result
  }

  api.dispatch(setToken(token))

  return rawBaseQuery({ ...request, retriedAfterRefresh: true }, api, extraOptions)
}

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Book',
    'Recipe',
    'Category',
    'Tag',
    'Ingredient',
    'User',
    'Review',
    'Notification',
    'Collaborator',
    'AdminUser',
    'Draft',
  ],
  endpoints: () => ({}),
})
