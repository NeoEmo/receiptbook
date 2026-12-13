import { Suspense } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { selectAuthStatus, selectUser } from '../features/auth/authSlice'
import { logoutSession } from '../features/auth/thunks'
import ThemeToggle from '../features/theme/ThemeToggle'
import { HeartIcon } from './FavoriteButton'
import NotificationBell from './NotificationBell'
import Spinner from './Spinner'
import ToastHost from './ToastHost'

export default function Layout() {
  const status = useSelector(selectAuthStatus)
  const user = useSelector(selectUser)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await dispatch(logoutSession())
    navigate('/', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="text-lg font-semibold text-slate-900 hover:text-slate-900 dark:text-slate-100 dark:hover:text-white"
          >
            ReceiptBook
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link to="/">Книги</Link>

            {status === 'unknown' ? (
              <span className="text-slate-400 dark:text-slate-500">Проверяем сессию…</span>
            ) : null}

            {status === 'anonymous' ? (
              <>
                <Link to="/login">Войти</Link>
                <Link to="/register" className="btn btn-secondary px-3 py-1.5">
                  Регистрация
                </Link>
              </>
            ) : null}

            {status === 'authenticated' ? (
              <>
                <Link to="/favorites" className="hidden sm:inline">
                  Избранное
                </Link>
                <Link
                  to="/favorites"
                  aria-label="Избранное"
                  title="Избранное"
                  className="text-rose-600 dark:text-rose-400 sm:hidden"
                >
                  <HeartIcon filled className="h-5 w-5" />
                </Link>
                <NotificationBell />
                {user?.role === 'ADMIN' ? (
                  <Link to="/admin/users" className="hidden sm:inline">
                    Админка
                  </Link>
                ) : null}
                <Link
                  to="/profile"
                  className="max-w-[12rem] truncate text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                >
                  {user?.fullName || user?.email || 'Профиль'}
                </Link>
                <button type="button" className="btn btn-secondary px-3 py-1.5" onClick={handleLogout}>
                  Выйти
                </button>
              </>
            ) : null}

            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </main>

      <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        ReceiptBook — учебный проект
      </footer>

      <ToastHost />
    </div>
  )
}
