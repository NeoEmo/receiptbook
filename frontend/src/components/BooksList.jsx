import BookCard from './BookCard'
import BooksTable from './BooksTable'
import Pagination from './Pagination'

/**
 * Список книг: таблица на широких экранах, карточки — на узких.
 * @param {object} props
 * @param {Array<object>} props.books книги текущей страницы
 * @param {number} props.page текущая страница
 * @param {number} props.totalPages всего страниц
 * @param {(page: number) => void} props.onPageChange смена страницы
 * @param {boolean} [props.isFetching] идёт загрузка
 * @param {boolean} [props.favoriteActions] показывать кнопку избранного у каждой книги
 */
export default function BooksList({
  books,
  page,
  totalPages,
  onPageChange,
  isFetching = false,
  favoriteActions = false,
}) {
  const pagination = (
    <Pagination
      page={page}
      totalPages={totalPages}
      onChange={onPageChange}
      disabled={isFetching}
    />
  )

  return (
    <div>
      <div className="hidden md:block table-wrap">
        <BooksTable books={books} favoriteActions={favoriteActions} />
        {pagination}
      </div>

      <div className="space-y-3 md:hidden">
        {books.map((book) => (
          <BookCard key={book.id} book={book} favoriteActions={favoriteActions} />
        ))}

        {totalPages > 1 ? <div className="card">{pagination}</div> : null}
      </div>
    </div>
  )
}
