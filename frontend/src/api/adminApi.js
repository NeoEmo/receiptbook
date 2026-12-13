import { baseApi } from './baseApi'

/**
 * Админские операции: пользователи и категории.
 * Все мутации инвалидируют списки, чтобы таблица сразу показывала новое состояние.
 */
export const adminApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAdminUsers: build.query({
      query: ({ page = 1, size = 20, q, role, sort = 'createdAt,desc' } = {}) => ({
        url: '/admin/users',
        params: { page, size, sort, ...(q ? { q } : {}), ...(role ? { role } : {}) },
      }),
      providesTags: ['AdminUser'],
    }),
    updateUserRole: build.mutation({
      query: ({ id, role }) => ({
        url: `/admin/users/${id}/role`,
        method: 'PATCH',
        body: { role },
      }),
      invalidatesTags: ['AdminUser'],
    }),
    blockUser: build.mutation({
      query: ({ id, reason, until }) => ({
        url: `/admin/users/${id}/block`,
        method: 'POST',
        body: { reason, until: until ?? null },
      }),
      invalidatesTags: ['AdminUser'],
    }),
    unblockUser: build.mutation({
      query: (id) => ({ url: `/admin/users/${id}/unblock`, method: 'POST' }),
      invalidatesTags: ['AdminUser'],
    }),
    resetUserPassword: build.mutation({
      query: (id) => ({ url: `/admin/users/${id}/reset-password`, method: 'POST' }),
    }),
    createCategory: build.mutation({
      query: (name) => ({ url: '/admin/categories', method: 'POST', body: { name } }),
      invalidatesTags: ['Category'],
    }),
    updateCategory: build.mutation({
      query: ({ id, name }) => ({
        url: `/admin/categories/${id}`,
        method: 'PATCH',
        body: { name },
      }),
      invalidatesTags: ['Category'],
    }),
    deleteCategory: build.mutation({
      query: (id) => ({ url: `/admin/categories/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Category'],
    }),
  }),
})

export const {
  useGetAdminUsersQuery,
  useUpdateUserRoleMutation,
  useBlockUserMutation,
  useUnblockUserMutation,
  useResetUserPasswordMutation,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
} = adminApi
