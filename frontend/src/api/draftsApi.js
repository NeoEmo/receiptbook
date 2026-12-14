import { baseApi } from './baseApi'

const listTag = { type: 'Draft', id: 'LIST' }
const draftTag = (id) => ({ type: 'Draft', id })

// fetchBaseQuery сам не ставит Content-Type для FormData: границу задаёт браузер
function screenshotBody(file) {
  const body = new FormData()
  body.append('file', file)
  return body
}

/**
 * Временные рецепты: корзина скриншотов со сроком жизни 31 день.
 * Черновик не связан с книгой и рецептом — только изображения.
 */
export const draftsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getDrafts: build.query({
      query: ({ page = 1, size = 10 } = {}) => ({
        url: '/recipe-drafts',
        params: { page, size },
      }),
      providesTags: (result) =>
        result?.items
          ? [...result.items.map(({ id }) => draftTag(id)), listTag]
          : [listTag],
    }),
    getDraft: build.query({
      query: (id) => `/recipe-drafts/${id}`,
      providesTags: (result, error, id) => [draftTag(id)],
    }),
    createDraft: build.mutation({
      query: () => ({ url: '/recipe-drafts', method: 'POST' }),
      invalidatesTags: [listTag],
    }),
    addDraftScreenshot: build.mutation({
      query: ({ id, file }) => ({
        url: `/recipe-drafts/${id}/screenshots`,
        method: 'POST',
        body: screenshotBody(file),
      }),
      invalidatesTags: (result, error, { id }) => [draftTag(id), listTag],
    }),
    removeDraftScreenshot: build.mutation({
      query: ({ id, screenshotId }) => ({
        url: `/recipe-drafts/${id}/screenshots/${screenshotId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, { id }) => [draftTag(id), listTag],
    }),
    deleteDraft: build.mutation({
      query: (id) => ({ url: `/recipe-drafts/${id}`, method: 'DELETE' }),
      invalidatesTags: (result, error, id) => [draftTag(id), listTag],
    }),
  }),
})

export const {
  useGetDraftsQuery,
  useGetDraftQuery,
  useCreateDraftMutation,
  useAddDraftScreenshotMutation,
  useRemoveDraftScreenshotMutation,
  useDeleteDraftMutation,
} = draftsApi
