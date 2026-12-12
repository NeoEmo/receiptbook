import { baseApi } from './baseApi'

/**
 * Избранные книги и рецепты.
 *
 * Сердце на странице обновляется оптимистично: если запрос упадёт, патч кэша
 * откатывается, а список перезапросится по инвалидации.
 */
export const favoritesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    favoriteBook: build.mutation({
      query: ({ id }) => ({ url: `/books/${id}/favorite`, method: 'POST' }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Book', id },
        { type: 'Book', id: 'LIST' },
      ],
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          baseApi.util.updateQueryData('getBook', id, (draft) => {
            if (draft) {
              draft.favorite = true
            }
          }),
        )

        try {
          await queryFulfilled
        } catch {
          patch.undo()
        }
      },
    }),
    unfavoriteBook: build.mutation({
      query: ({ id }) => ({ url: `/books/${id}/favorite`, method: 'DELETE' }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Book', id },
        { type: 'Book', id: 'LIST' },
      ],
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          baseApi.util.updateQueryData('getBook', id, (draft) => {
            if (draft) {
              draft.favorite = false
            }
          }),
        )

        try {
          await queryFulfilled
        } catch {
          patch.undo()
        }
      },
    }),
    favoriteRecipe: build.mutation({
      query: ({ id }) => ({ url: `/recipes/${id}/favorite`, method: 'POST' }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Recipe', id },
        { type: 'Recipe', id: 'LIST' },
      ],
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          baseApi.util.updateQueryData('getRecipe', id, (draft) => {
            if (draft) {
              draft.favorite = true
            }
          }),
        )

        try {
          await queryFulfilled
        } catch {
          patch.undo()
        }
      },
    }),
    unfavoriteRecipe: build.mutation({
      query: ({ id }) => ({ url: `/recipes/${id}/favorite`, method: 'DELETE' }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Recipe', id },
        { type: 'Recipe', id: 'LIST' },
      ],
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          baseApi.util.updateQueryData('getRecipe', id, (draft) => {
            if (draft) {
              draft.favorite = false
            }
          }),
        )

        try {
          await queryFulfilled
        } catch {
          patch.undo()
        }
      },
    }),
  }),
})

export const {
  useFavoriteBookMutation,
  useUnfavoriteBookMutation,
  useFavoriteRecipeMutation,
  useUnfavoriteRecipeMutation,
} = favoritesApi
