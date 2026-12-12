import { baseApi } from './baseApi'

const UNREAD_TAG = { type: 'Notification', id: 'UNREAD' }
const LIST_TAG = { type: 'Notification', id: 'LIST' }

/**
 * In-app уведомления.
 *
 * В DTO пока нет ссылки на объект (`targetType`/`targetId`/`url`),
 * поэтому уведомление можно только прочитать, но не открыть.
 */
export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getNotifications: build.query({
      query: ({ page = 1, size = 20 } = {}) => ({
        url: '/notifications',
        params: { page, size },
      }),
      providesTags: (result) =>
        result?.items
          ? [
              ...result.items.map(({ id }) => ({ type: 'Notification', id })),
              LIST_TAG,
            ]
          : [LIST_TAG],
    }),
    getUnreadCount: build.query({
      query: () => '/notifications/unread-count',
      providesTags: [UNREAD_TAG],
    }),
    markNotificationRead: build.mutation({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'POST' }),
      invalidatesTags: (result, error, id) => [
        { type: 'Notification', id },
        UNREAD_TAG,
      ],
    }),
    markAllNotificationsRead: build.mutation({
      query: () => ({ url: '/notifications/read-all', method: 'POST' }),
      invalidatesTags: [LIST_TAG, UNREAD_TAG],
    }),
  }),
})

export const {
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = notificationsApi
