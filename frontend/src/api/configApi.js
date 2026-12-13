import { baseApi } from './baseApi'

/**
 * Публичные настройки бэкенда, безопасные для отдачи в браузер.
 */
export const configApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getPublicConfig: build.query({
      query: () => '/config/public',
    }),
  }),
})

export const { useGetPublicConfigQuery } = configApi
