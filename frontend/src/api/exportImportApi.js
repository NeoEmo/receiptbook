import { baseApi } from './baseApi'

/**
 * Личный экспорт и импорт данных.
 * Импорт добавляет записи к существующим, дубликаты по названию пропускает сервер.
 */
export const exportImportApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    exportData: build.query({
      query: ({ includeFavorites = false, anonymize = true } = {}) => ({
        url: '/users/me/export',
        params: { includeFavorites, anonymize },
      }),
    }),
    importData: build.mutation({
      query: (body) => ({ url: '/users/me/import', method: 'POST', body }),
      invalidatesTags: ['Book', 'Recipe', 'Category', 'Tag', 'Ingredient'],
    }),
  }),
})

export const { useLazyExportDataQuery, useImportDataMutation } = exportImportApi
