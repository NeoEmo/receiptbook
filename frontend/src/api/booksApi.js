import { baseApi } from './baseApi'

// Счётчик рецептов на странице книги меняется вместе со списком рецептов
const BOOK_TAGS = ['Book']

export const booksApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getBooks: build.query({
      query: (params = {}) => ({ url: '/books', params }),
      providesTags: (result) =>
        result?.items
          ? [
              ...result.items.map(({ id }) => ({ type: 'Book', id })),
              { type: 'Book', id: 'LIST' },
            ]
          : [{ type: 'Book', id: 'LIST' }],
    }),
    getBook: build.query({
      query: (id) => `/books/${id}`,
      providesTags: (result, error, id) => [{ type: 'Book', id }],
    }),
    createBook: build.mutation({
      query: (body) => ({ url: '/books', method: 'POST', body }),
      invalidatesTags: BOOK_TAGS,
    }),
    updateBook: build.mutation({
      query: ({ id, ...body }) => ({ url: `/books/${id}`, method: 'PATCH', body }),
      invalidatesTags: BOOK_TAGS,
    }),
    deleteBook: build.mutation({
      query: (id) => ({ url: `/books/${id}`, method: 'DELETE' }),
      invalidatesTags: [...BOOK_TAGS, 'Recipe'],
    }),
    // форк копирует книгу вместе с рецептами, поэтому обновляем оба списка
    forkBook: build.mutation({
      query: (id) => ({ url: `/books/${id}/fork`, method: 'POST' }),
      invalidatesTags: [...BOOK_TAGS, 'Recipe'],
    }),
  }),
})

export const {
  useGetBooksQuery,
  useGetBookQuery,
  useCreateBookMutation,
  useUpdateBookMutation,
  useDeleteBookMutation,
  useForkBookMutation,
} = booksApi
