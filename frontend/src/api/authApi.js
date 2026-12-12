import { baseApi } from './baseApi'

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation({
      query: (credentials) => ({ url: '/auth/login', method: 'POST', body: credentials }),
    }),
    register: build.mutation({
      query: (user) => ({ url: '/users', method: 'POST', body: user }),
    }),
    // Провайдеры входа (сейчас только Google) — публичный конфиг, без него кнопка не показывается
    getAuthProviders: build.query({
      query: () => '/auth/providers',
    }),
    // Обмен Google ID token на нашу пару access-токен + refresh-cookie
    googleLogin: build.mutation({
      query: (idToken) => ({ url: '/auth/google', method: 'POST', body: { idToken } }),
    }),
    logout: build.mutation({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
    }),
    getMe: build.query({
      query: () => '/users/me',
      providesTags: ['User'],
    }),
    updateMe: build.mutation({
      query: (body) => ({ url: '/users/me', method: 'PATCH', body }),
      invalidatesTags: ['User'],
    }),
    verifyEmail: build.mutation({
      query: (token) => ({ url: '/auth/verify-email', method: 'POST', body: { token } }),
    }),
    resendVerification: build.mutation({
      query: (email) => ({ url: '/auth/resend-verification', method: 'POST', body: { email } }),
    }),
    logoutAll: build.mutation({
      query: () => ({ url: '/auth/logout-all', method: 'POST' }),
    }),
  }),
})

export const {
  useLoginMutation,
  useRegisterMutation,
  useGetAuthProvidersQuery,
  useGoogleLoginMutation,
  useLogoutMutation,
  useGetMeQuery,
  useUpdateMeMutation,
  useVerifyEmailMutation,
  useResendVerificationMutation,
  useLogoutAllMutation,
} = authApi
