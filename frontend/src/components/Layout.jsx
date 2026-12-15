import { Suspense } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { selectAuthStatus, selectUser } from '../features/auth/authSlice'
import { logoutSession } from '../features/auth/thunks'
import ThemeToggle from '../features/theme/ThemeToggle'
import { HeartIcon } from './FavoriteButton'
import Footer from './Footer'
import NotificationBell from './NotificationBell'
import ProfileMenu from './ProfileMenu'
import SearchBox from './SearchBox'
import Spinner from './Spinner'
import ToastHost from './ToastHost'

function BookIcon({ className = 'h-5 w-5 sm:hidden' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  )
}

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
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="shrink-0 whitespace-nowrap text-base font-semibold text-slate-900 hover:text-slate-900 sm:text-lg dark:text-slate-100 dark:hover:text-white"
          >
            ReceiptBook
          </Link>
          <nav className="flex min-w-0 items-center gap-1.5 text-sm sm:gap-4">
            <SearchBox />

            {status === 'authenticated' ? <NotificationBell /> : null}

            <Link to="/catalog" aria-label="Книги" title="Книги" className="inline-flex items-center">
              <span className="hidden sm:inline">Книги</span>
              <BookIcon />
            </Link>

            {status === 'unknown' ? (
              <span className="text-slate-400 dark:text-slate-500">Проверяем сессию…</span>
            ) : null}

            {status === 'anonymous' ? (
              <>
                <Link to="/login" className="whitespace-nowrap">
                  Войти
                </Link>
                <Link
                  to="/register"
                  className="btn btn-secondary whitespace-nowrap px-2 py-1 text-xs sm:px-3 sm:py-1.5 sm:text-sm"
                >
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

                <ProfileMenu
                  name={user?.fullName || user?.email || 'Профиль'}
                  onLogout={handleLogout}
                />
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

      <Footer />

      <ToastHost />
    </div>
  )
}
