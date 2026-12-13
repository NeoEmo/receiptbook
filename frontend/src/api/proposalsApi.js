import { baseApi } from './baseApi'

const proposalTag = (id) => ({ type: 'Proposal', id })
const recipeProposalsTag = (recipeId) => ({ type: 'Proposal', id: `recipe-${recipeId}` })
const commentsTag = (proposalId) => ({ type: 'Comment', id: proposalId })

/**
 * Предложения изменений рецептов и комментарии к ним.
 *
 * Список предложений фильтрует сервер: владелец, админ и со-авторы с WRITE
 * видят все, остальные — только свои.
 */
export const proposalsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getRecipeProposals: build.query({
      query: ({ recipeId, page = 1, size = 10 }) => ({
        url: `/recipes/${recipeId}/proposals`,
        params: { page, size },
      }),
      providesTags: (result, error, { recipeId }) => [recipeProposalsTag(recipeId)],
    }),
    getProposal: build.query({
      query: (id) => `/proposals/${id}`,
      providesTags: (result, error, id) => [proposalTag(id)],
    }),
    createProposal: build.mutation({
      query: ({ recipeId, comment, payload }) => ({
        url: `/recipes/${recipeId}/proposals`,
        method: 'POST',
        body: { comment: comment?.trim() || null, payload },
      }),
      invalidatesTags: (result, error, { recipeId }) => [
        recipeProposalsTag(recipeId),
        { type: 'Proposal', id: 'LIST' },
      ],
    }),
    decideProposal: build.mutation({
      query: ({ id, action }) => ({ url: `/proposals/${id}/${action}`, method: 'POST' }),
      invalidatesTags: (result, error, { id, action }) => [
        proposalTag(id),
        { type: 'Proposal', id: 'LIST' },
        ...(result?.recipeId ? [recipeProposalsTag(result.recipeId)] : []),
        // принятое предложение меняет рецепт
        ...(action === 'accept' && result?.recipeId
          ? [{ type: 'Recipe', id: result.recipeId }]
          : []),
      ],
    }),
    getProposalComments: build.query({
      query: ({ proposalId, page = 1, size = 20 }) => ({
        url: `/proposals/${proposalId}/comments`,
        params: { page, size },
      }),
      providesTags: (result, error, { proposalId }) => [commentsTag(proposalId)],
    }),
    createProposalComment: build.mutation({
      query: ({ proposalId, text, replyToCommentId }) => ({
        url: `/proposals/${proposalId}/comments`,
        method: 'POST',
        body: { text, replyToCommentId: replyToCommentId ?? null },
      }),
      invalidatesTags: (result, error, { proposalId }) => [commentsTag(proposalId)],
    }),
    deleteProposalComment: build.mutation({
      query: ({ id }) => ({ url: `/comments/${id}`, method: 'DELETE' }),
      invalidatesTags: (result, error, { proposalId }) => [commentsTag(proposalId)],
    }),
  }),
})

export const {  useGetRecipeProposalsQuery,
  useGetProposalQuery,
  useCreateProposalMutation,
  useDecideProposalMutation,
  useGetProposalCommentsQuery,
  useCreateProposalCommentMutation,
  useDeleteProposalCommentMutation,
} = proposalsApi
