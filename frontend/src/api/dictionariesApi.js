import { baseApi } from './baseApi'

export const dictionariesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCategories: build.query({
      query: () => '/categories',
      providesTags: ['Category'],
    }),
    searchTags: build.query({
      query: ({ q = '', limit = 20 } = {}) => ({
        url: '/tags',
        params: { q, limit },
      }),
      providesTags: ['Tag'],
    }),
    getTag: build.query({
      query: (id) => `/tags/${id}`,
      providesTags: (result, error, id) => [{ type: 'Tag', id }],
    }),
    createTag: build.mutation({
      query: (title) => ({ url: '/tags', method: 'POST', body: { title } }),
      invalidatesTags: ['Tag'],
    }),
    searchIngredients: build.query({
      query: ({ q = '', limit = 20 } = {}) => ({
        url: '/ingredients',
        params: { q, limit },
      }),
      providesTags: ['Ingredient'],
    }),
    getIngredient: build.query({
      query: (id) => `/ingredients/${id}`,
      providesTags: (result, error, id) => [{ type: 'Ingredient', id }],
    }),
    createIngredient: build.mutation({
      query: (name) => ({ url: '/ingredients', method: 'POST', body: { name } }),
      invalidatesTags: ['Ingredient'],
    }),
  }),
})

export const {
  useGetCategoriesQuery,
  useSearchTagsQuery,
  useGetTagQuery,
  useCreateTagMutation,
  useSearchIngredientsQuery,
  useGetIngredientQuery,
  useCreateIngredientMutation,
} = dictionariesApi
