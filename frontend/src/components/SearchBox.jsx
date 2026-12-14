import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

export function SearchIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
      className={className}
    >
      <circle cx="11" cy="11" r="6.5" />
      <path strokeLinecap="round" d="m16 16 4 4" />
    </svg>
  )
}

/**
 * Поиск книг и рецептов в шапке: поле на широких экранах, иконка на мобильных.
 */
export default function SearchBox() {
  const navigate = useNavigate()
  const location = useLocation()
  const [value, setValue] = useState('')

  useEffect(() => {
    if (location.pathname === '/search') {
      setValue(new URLSearchParams(location.search).get('q') ?? '')
    } else {
      setValue('')
    }
  }, [location.pathname, location.search])

  const handleSubmit = (event) => {
    event.preventDefault()
    const query = value.trim()

    if (!query) {
      return
    }

    navigate(`/search?q=${encodeURIComponent(query)}`)
  }

  return (
    <>
      <form
        role="search"
        onSubmit={handleSubmit}
        className="relative hidden md:block"
        aria-label="Поиск книг и рецептов"
      >
        <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
        <input
          type="search"
          className="input h-9 w-48 py-1 pl-8 pr-2 text-sm lg:w-64"
          placeholder="Поиск книг и рецептов"
          aria-label="Поиск книг и рецептов"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </form>

      <Link
        to="/search"
        aria-label="Поиск книг и рецептов"
        title="Поиск книг и рецептов"
        className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white md:hidden"
      >
        <SearchIcon className="h-5 w-5" />
      </Link>
    </>
  )
}
