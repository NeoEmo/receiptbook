import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  useFavoriteBookMutation,
  useFavoriteRecipeMutation,
  useUnfavoriteBookMutation,
  useUnfavoriteRecipeMutation,
} from '../api/favoritesApi'
import { useCurrentUser } from '../features/auth/useCurrentUser'
import { pushToast } from '../features/toast/toastSlice'
import { getApiErrorMessage } from '../utils/errors'

export function HeartIcon({ filled = false, className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 20.5l-1.3-1.2C6.2 15.3 3.5 12.9 3.5 9.9a4.6 4.6 0 014.7-4.6c1.5 0 2.9.7 3.8 1.9a4.8 4.8 0 013.8-1.9 4.6 4.6 0 014.7 4.6c0 3-2.7 5.4-7.2 9.4L12 20.5z"
      />
    </svg>
  )
}

/**
 * Кнопка «В избранное / В избранном».
 * Гость отправляется на вход, авторизованный видит оптимистичное переключение.
 * @param {object} props
 * @param {'book'|'recipe'} props.kind
 * @param {number|string} props.id
 * @param {boolean} props.favorite
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.compact] только иконка
 * @param {string} [props.className]
 */
export default function FavoriteButton({
  kind,
  id,
  favorite,
  disabled = false,
  compact = false,
  className = '',
}) {
  const user = useCurrentUser()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const [favoriteBook] = useFavoriteBookMutation()
  const [unfavoriteBook] = useUnfavoriteBookMutation()
  const [favoriteRecipe] = useFavoriteRecipeMutation()
  const [unfavoriteRecipe] = useUnfavoriteRecipeMutation()
  const [isBusy, setIsBusy] = useState(false)

  const isBook = kind === 'book'
  const add = isBook ? favoriteBook : favoriteRecipe
  const remove = isBook ? unfavoriteBook : unfavoriteRecipe

  const handleClick = async () => {
    if (!user) {
      navigate('/login', {
        state: {
          from: `${location.pathname}${location.search}${location.hash}`,
          message: 'Войдите, чтобы добавлять книги и рецепты в избранное',
        },
      })
      return
    }

    setIsBusy(true)

    try {
      await (favorite ? remove({ id }) : add({ id })).unwrap()
    } catch (apiError) {
      dispatch(pushToast(getApiErrorMessage(apiError), 'error'))
    } finally {
      setIsBusy(false)
    }
  }

  const label = favorite ? 'В избранном' : 'В избранное'

  return (
    <button
      type="button"
      className={`btn btn-secondary ${compact ? 'px-2' : ''} ${
        favorite ? 'text-rose-600 dark:text-rose-400' : ''
      } ${className}`}
      aria-pressed={Boolean(favorite)}
      aria-label={compact ? label : undefined}
      title={compact ? label : undefined}
      disabled={disabled || isBusy}
      onClick={handleClick}
    >
      <HeartIcon filled={Boolean(favorite)} />
      {compact ? null : <span className="ml-1.5">{isBusy ? 'Сохраняем…' : label}</span>}
    </button>
  )
}
