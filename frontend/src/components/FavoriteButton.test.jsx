// @vitest-environment jsdom
import { configureStore } from '@reduxjs/toolkit'
import { fireEvent, render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import authReducer, { markAnonymous } from '../features/auth/authSlice'
import { baseApi } from '../api/baseApi'
import FavoriteButton from './FavoriteButton'

function createStore() {
  const store = configureStore({
    reducer: {
      auth: authReducer,
      theme: (state = {}) => state,
      toast: (state = { items: [] }) => state,
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
  })

  store.dispatch(markAnonymous())

  return store
}

function LoginProbe() {
  const location = useLocation()

  return <p>{location.state?.message ?? 'нет сообщения'}</p>
}

describe('FavoriteButton', () => {
  it('отправляет гостя на вход с объяснением', async () => {
    render(
      <Provider store={createStore()}>
        <MemoryRouter initialEntries={['/books/1']}>
          <Routes>
            <Route path="/books/1" element={<FavoriteButton kind="book" id={1} favorite={false} />} />
            <Route path="/login" element={<LoginProbe />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'В избранное' }))

    expect(
      await screen.findByText('Войдите, чтобы добавлять книги и рецепты в избранное'),
    ).toBeInTheDocument()
  })
})
