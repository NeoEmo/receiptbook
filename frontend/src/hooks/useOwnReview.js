import { useCallback, useEffect, useState } from 'react'
import { useGetBookReviewsQuery, useGetRecipeReviewsQuery } from '../api/reviewsApi'

const SCAN_SIZE = 50

/**
 * Ищет отзыв текущего пользователя, листая страницы отзывов.
 *
 * Бэкенд не отдаёт «мой отзыв» отдельным запросом и не фильтрует список по автору,
 * поэтому приходится сканировать страницы (не больше 50 отзывов на страницу).
 * Когда появится `mine=true` или поле `myReview`, хук заменится одним запросом.
 *
 * @param {object} params
 * @param {'book'|'recipe'} params.kind
 * @param {number|string|undefined} params.targetId
 * @param {number|undefined} params.userId
 * @param {boolean} [params.enabled] сканировать ли (для приватных книг отзывы недоступны)
 * @returns {{ownReview: object|null, isScanning: boolean, setOwnReview: Function, reload: Function}}
 */
export function useOwnReview({ kind, targetId, userId, enabled = true }) {
  const [page, setPage] = useState(1)
  const [ownReview, setOwnReview] = useState(null)
  const [done, setDone] = useState(false)

  useEffect(() => {
    setPage(1)
    setOwnReview(null)
    setDone(false)
  }, [kind, targetId, userId])

  const baseSkip = !enabled || !userId || !targetId || done

  const bookQuery = useGetBookReviewsQuery(
    { bookId: targetId, page, size: SCAN_SIZE },
    { skip: kind !== 'book' || baseSkip },
  )
  const recipeQuery = useGetRecipeReviewsQuery(
    { recipeId: targetId, page, size: SCAN_SIZE },
    { skip: kind !== 'recipe' || baseSkip },
  )

  const query = kind === 'book' ? bookQuery : recipeQuery

  useEffect(() => {
    if (baseSkip || !query.currentData) {
      return
    }

    const found = query.currentData.items?.find((review) => review.authorId === userId)

    if (found) {
      setOwnReview(found)
      setDone(true)
      return
    }

    if (page < (query.currentData.totalPages ?? 0)) {
      setPage((current) => current + 1)
      return
    }

    setDone(true)
  }, [baseSkip, page, query.currentData, userId])

  const reload = useCallback(() => {
    setPage(1)
    setOwnReview(null)
    setDone(false)
  }, [])

  return {
    ownReview,
    isScanning: Boolean(enabled && userId && targetId) && !done,
    setOwnReview,
    reload,
  }
}
