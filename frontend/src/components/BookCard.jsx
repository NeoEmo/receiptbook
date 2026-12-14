import { Link } from 'react-router-dom'
import { formatDateTime, plural } from '../utils/format'
import { labelOf, visibilityLabels } from '../utils/labels'
import FavoriteButton, { HeartIcon } from './FavoriteButton'
import IconImage from './IconImage'
import TagList from './TagList'

/**
 * Карточка книги для узких экранов: заменяет таблицу, чтобы не было горизонтального скролла.
 * @param {{book: object, favoriteActions?: boolean}} props
 */
export default function BookCard({ book, favoriteActions = false }) {
  return (
    <article className="card card-hover">
      <div className="card-body space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2">
            <IconImage kind="book" id={book.id} iconUrl={book.iconUrl} className="h-12 w-12" />
            <div className="flex min-w-0 items-center gap-2">
              <Link to={`/books/${book.id}`} className="font-semibold">
                {book.title}
              </Link>
              {favoriteActions ? (
                <FavoriteButton compact kind="book" id={book.id} favorite={Boolean(book.favorite)} />
              ) : book.favorite ? (
                <span className="text-rose-500" title="В избранном" aria-label="В избранном">
                  <HeartIcon filled />
                </span>
              ) : null}
              {book.forkedFromId ? (
                <span
                  className="badge"
                  title={book.forkedFromTitle ? `Форк «${book.forkedFromTitle}»` : 'Форк'}
                >
                  Форк
                </span>
              ) : null}
              {book.collaborator ? (
                <span className="badge" title="Вы со-автор этой книги">
                  Со-автор
                </span>
              ) : null}
            </div>
          </div>
          <span className="badge shrink-0">{labelOf(visibilityLabels, book.visibility)}</span>
        </div>

        {book.description ? (
          <p className="line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
            {book.description}
          </p>
        ) : null}

        <p className="text-xs text-slate-500 dark:text-slate-400">
          {book.authorName || '—'} · {book.recipeCount}{' '}
          {plural(book.recipeCount, 'рецепт', 'рецепта', 'рецептов')} ·{' '}
          {formatDateTime(book.createdAt)}
        </p>

        {book.tags?.length ? <TagList tags={book.tags} tab="books" /> : null}
      </div>
    </article>
  )
}
