import { baseApi } from './baseApi'

const bookTags = (bookId) => [
  { type: 'Review', id: `book-${bookId}` },
  { type: 'Review', id: `mine-book-${bookId}` },
  { type: 'Book', id: bookId },
  { type: 'Book', id: 'LIST' },
]

const recipeTags = (recipeId) => [
  { type: 'Review', id: `recipe-${recipeId}` },
  { type: 'Review', id: `mine-recipe-${recipeId}` },
  { type: 'Recipe', id: recipeId },
  { type: 'Recipe', id: 'LIST' },
]

/**
 * Отзывы и рейтинги книг и рецептов.
 */
export const reviewsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getBookReviews: build.query({
      query: ({ bookId, page = 1, size = 5 }) => ({
        url: `/books/${bookId}/reviews`,
        params: { page, size },
      }),
      providesTags: (result, error, { bookId }) => [{ type: 'Review', id: `book-${bookId}` }],
    }),
    getMyBookReview: build.query({
      query: (bookId) => `/books/${bookId}/reviews/mine`,
      providesTags: (result, error, bookId) => [
        { type: 'Review', id: `mine-book-${bookId}` },
      ],
    }),
    createBookReview: build.mutation({
      query: ({ bookId, ...body }) => ({
        url: `/books/${bookId}/reviews`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { bookId }) => bookTags(bookId),
    }),
    updateBookReview: build.mutation({
      query: ({ id, bookId, ...body }) => ({
        url: `/book-reviews/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (result, error, { bookId }) => bookTags(bookId),
    }),
    deleteBookReview: build.mutation({
      query: ({ id }) => ({ url: `/book-reviews/${id}`, method: 'DELETE' }),
      invalidatesTags: (result, error, { bookId }) => bookTags(bookId),
    }),
    getRecipeReviews: build.query({
      query: ({ recipeId, page = 1, size = 5 }) => ({
        url: `/recipes/${recipeId}/reviews`,
        params: { page, size },
      }),
      providesTags: (result, error, { recipeId }) => [{ type: 'Review', id: `recipe-${recipeId}` }],
    }),
    getMyRecipeReview: build.query({
      query: (recipeId) => `/recipes/${recipeId}/reviews/mine`,
      providesTags: (result, error, recipeId) => [
        { type: 'Review', id: `mine-recipe-${recipeId}` },
      ],
    }),
    createRecipeReview: build.mutation({
      query: ({ recipeId, ...body }) => ({
        url: `/recipes/${recipeId}/reviews`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { recipeId }) => recipeTags(recipeId),
    }),
    updateRecipeReview: build.mutation({
      query: ({ id, recipeId, ...body }) => ({
        url: `/recipe-reviews/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (result, error, { recipeId }) => recipeTags(recipeId),
    }),
    deleteRecipeReview: build.mutation({
      query: ({ id }) => ({ url: `/recipe-reviews/${id}`, method: 'DELETE' }),
      invalidatesTags: (result, error, { recipeId }) => recipeTags(recipeId),
    }),
  }),
})

export const {
  useGetBookReviewsQuery,
  useGetMyBookReviewQuery,
  useCreateBookReviewMutation,
  useUpdateBookReviewMutation,
  useDeleteBookReviewMutation,
  useGetRecipeReviewsQuery,
  useGetMyRecipeReviewQuery,
  useCreateRecipeReviewMutation,
  useUpdateRecipeReviewMutation,
  useDeleteRecipeReviewMutation,
} = reviewsApi
