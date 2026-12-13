import { useCallback, useEffect, useState } from 'react'
import { useGetMyBookReviewQuery, useGetMyRecipeReviewQuery } from '../api/reviewsApi'

/**
 * Свой отзыв на книгу или рецепт.
 *
 * Бэкенд отдаёт его отдельным запросом `GET .../reviews/mine`:
 * `404` означает, что отзыва ещё нет. Локальный `manual` нужен, чтобы
 * сразу показать созданный/изменённый/удалённый отзыв до перезапроса.
 *
 * @param {object} params
 * @param {'book'|'recipe'} params.kind
 * @param {number|string|undefined} params.targetId
 * @param {number|undefined} params.userId
 * @param {boolean} [params.enabled] запрашивать ли (для приватных книг не нужно)
 * @returns {{ownReview: object|null, isScanning: boolean, setOwnReview: Function, reload: Function}}
 */
export function useOwnReview({ kind, targetId, userId, enabled = true }) {
  const skip = !enabled || !userId || !targetId

  const bookQuery = useGetMyBookReviewQuery(targetId, { skip: skip || kind !== 'book' })
  const recipeQuery = useGetMyRecipeReviewQuery(targetId, { skip: skip || kind !== 'recipe' })
  const query = kind === 'book' ? bookQuery : recipeQuery

  const [manual, setManual] = useState(undefined)

  // при переходе на другую книгу/рецепт локальная подсказка сбрасывается
  useEffect(() => {
    setManual(undefined)
  }, [kind, targetId, userId])

  const fromServer = query.error?.status === 404 ? null : query.data ?? null
  const ownReview = manual !== undefined ? manual : fromServer
  const isScanning = !skip && query.isLoading

  const setOwnReview = useCallback((value) => {
    setManual(value)
  }, [])

  const refresh = query.refetch

  const reload = useCallback(() => {
    setManual(undefined)
    refresh()
  }, [refresh])

  return { ownReview, isScanning, setOwnReview, reload }
}
