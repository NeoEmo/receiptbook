import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Номер страницы из URL. Для нескольких списков на одной странице можно
 * задать своё имя параметра, чтобы пагинации не конфликтовали.
 * @param {string} [param]
 * @returns {[number, (page: number) => void]}
 */
export function usePageParam(param = 'page') {
  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(1, Number(searchParams.get(param)) || 1)

  const setPage = useCallback(
    (nextPage) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)

        if (nextPage <= 1) {
          next.delete(param)
        } else {
          next.set(param, String(nextPage))
        }

        return next
      })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [param, setSearchParams],
  )

  return [page, setPage]
}
