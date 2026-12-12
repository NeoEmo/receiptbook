import { configureStore } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'
import { baseApi } from '../api/baseApi'
import authReducer from '../features/auth/authSlice'
import themeReducer from '../features/theme/themeSlice'
import toastReducer from '../features/toast/toastSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    theme: themeReducer,
    toast: toastReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
})

// нужно для refetchOnFocus / refetchOnReconnect (например, счётчик уведомлений)
setupListeners(store.dispatch)
