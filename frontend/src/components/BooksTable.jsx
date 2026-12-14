import { Link } from 'react-router-dom'
import { formatDateTime } from '../utils/format'
import { labelOf, visibilityLabels } from '../utils/labels'
import FavoriteButton, { HeartIcon } from './FavoriteButton'
import IconImage from './IconImage'
import TagList from './TagList'

export default function BooksTable({ books = [], favoriteActions = false }) {
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Книга</th>
          <th>Описание</th>
          <th>Рецептов</th>
          <th>Автор</th>
          <th>Видимость</th>
          <th>Теги</th>
          <th>Создана</th>
        </tr>
      </thead>
      <tbody>
        {books.map((book) => (
          <tr key={book.id}>
            <td className="min-w-48">
              <div className="flex items-center gap-2">
                <IconImage kind="book" id={book.id} iconUrl={book.iconUrl} className="h-9 w-9" />
                <Link to={`/books/${book.id}`} className="font-medium">
                  {book.title}
                </Link>
                {favoriteActions ? (
                  <FavoriteButton
                    compact
                    kind="book"
                    id={book.id}
                    favorite={Boolean(book.favorite)}
                  />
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
            </td>
            <td className="max-w-xs text-slate-600 dark:text-slate-400">
              <span className="line-clamp-2">{book.description || '—'}</span>
            </td>
            <td>{book.recipeCount}</td>
            <td>{book.authorName || '—'}</td>
            <td>
              <span className="badge">{labelOf(visibilityLabels, book.visibility)}</span>
            </td>
            <td>
              <TagList tags={book.tags} tab="books" />
            </td>
            <td className="whitespace-nowrap text-slate-600 dark:text-slate-400">{formatDateTime(book.createdAt)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
