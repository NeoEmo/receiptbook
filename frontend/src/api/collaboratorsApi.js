import { baseApi } from './baseApi'

const collaboratorsTag = (bookId) => ({ type: 'Collaborator', id: bookId })

/**
 * Со-авторы книги.
 *
 * Чтение списка доступно только владельцу и администратору
 * (`canManageCollaborators` в `BookDTO`), поэтому блок в UI видят только они.
 */
export const collaboratorsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCollaborators: build.query({
      query: (bookId) => `/books/${bookId}/collaborators`,
      providesTags: (result, error, bookId) => [collaboratorsTag(bookId)],
    }),
    addCollaborator: build.mutation({
      query: ({ bookId, email, permissions }) => ({
        url: `/books/${bookId}/collaborators`,
        method: 'POST',
        body: { email, permissions },
      }),
      invalidatesTags: (result, error, { bookId }) => [collaboratorsTag(bookId)],
    }),
    updateCollaborator: build.mutation({
      query: ({ bookId, collaboratorId, permissions }) => ({
        url: `/books/${bookId}/collaborators/${collaboratorId}`,
        method: 'PATCH',
        body: { permissions },
      }),
      invalidatesTags: (result, error, { bookId }) => [collaboratorsTag(bookId)],
    }),
    removeCollaborator: build.mutation({
      query: ({ bookId, collaboratorId }) => ({
        url: `/books/${bookId}/collaborators/${collaboratorId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, { bookId }) => [collaboratorsTag(bookId)],
    }),
  }),
})

export const {
  useGetCollaboratorsQuery,
  useAddCollaboratorMutation,
  useUpdateCollaboratorMutation,
  useRemoveCollaboratorMutation,
} = collaboratorsApi
