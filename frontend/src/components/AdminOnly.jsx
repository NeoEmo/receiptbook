import { Link } from 'react-router-dom'
import { useCurrentUser } from '../features/auth/useCurrentUser'
import EmptyState from './EmptyState'

/**
 * Показывает содержимое только администратору.
 * @param {{children: React.ReactNode}} props
 */
export default function AdminOnly({ children }) {
  const user = useCurrentUser()

  if (user?.role !== 'ADMIN') {
    return (
      <div className="card">
        <EmptyState
          title="Доступ только администратору"
          description="Этот раздел доступен пользователям с ролью «Администратор»."
          action={
            <Link to="/" className="btn btn-secondary">
              Все книги
            </Link>
          }
        />
      </div>
    )
  }

  return children
}
