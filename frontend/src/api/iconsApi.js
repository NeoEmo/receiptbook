import { baseApi } from './baseApi'

// fetchBaseQuery сам не ставит Content-Type для FormData: границу задаёт браузер
function imageBody(file) {
  const body = new FormData()
  body.append('file', file)
  return body
}

// <img> не умеет отправлять Authorization, а иконки приватных книг и рецептов
// отдаются только с токеном. Поэтому тянем файл через RTK Query и превращаем
// в data URL — со строкой в кэше Redux работает без проблем.
function toDataUrl(response) {
  return response.blob().then(
    (blob) =>
      new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
      }),
  )
}

// Отдельный тег для файла иконки: удаление не должно перезапрашивать уже удалённый файл,
// а замена — наоборот, должна обновить превью, пока `iconUrl` не изменился.
const iconTag = (type, id) => ({ type, id: `icon-${id}` })

/**
 * Иконки книг и рецептов: загрузка, удаление и чтение файла.
 * Теги совпадают с тегами DTO, поэтому замена иконки обновляет и превью, и карточки.
 */
export const iconsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getBookIcon: build.query({
      query: (id) => ({ url: `/books/${id}/icon`, responseHandler: toDataUrl }),
      providesTags: (result, error, id) => [iconTag('Book', id)],
    }),
    getRecipeIcon: build.query({
      query: (id) => ({ url: `/recipes/${id}/icon`, responseHandler: toDataUrl }),
      providesTags: (result, error, id) => [iconTag('Recipe', id)],
    }),
    uploadBookIcon: build.mutation({
      query: ({ id, file }) => ({
        url: `/books/${id}/icon`,
        method: 'POST',
        body: imageBody(file),
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Book', id },
        { type: 'Book', id: 'LIST' },
        iconTag('Book', id),
      ],
    }),
    deleteBookIcon: build.mutation({
      query: (id) => ({ url: `/books/${id}/icon`, method: 'DELETE' }),
      invalidatesTags: (result, error, id) => [
        { type: 'Book', id },
        { type: 'Book', id: 'LIST' },
      ],
    }),
    uploadRecipeIcon: build.mutation({
      query: ({ id, file }) => ({
        url: `/recipes/${id}/icon`,
        method: 'POST',
        body: imageBody(file),
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Recipe', id },
        { type: 'Recipe', id: 'LIST' },
        iconTag('Recipe', id),
      ],
    }),
    deleteRecipeIcon: build.mutation({
      query: (id) => ({ url: `/recipes/${id}/icon`, method: 'DELETE' }),
      invalidatesTags: (result, error, id) => [
        { type: 'Recipe', id },
        { type: 'Recipe', id: 'LIST' },
      ],
    }),
  }),
})

export const {
  useGetBookIconQuery,
  useGetRecipeIconQuery,
  useUploadBookIconMutation,
  useDeleteBookIconMutation,
  useUploadRecipeIconMutation,
  useDeleteRecipeIconMutation,
} = iconsApi
