import { useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import AppearanceHint from '../components/AppearanceHint'
import BooksScopeMenu from '../components/BooksScopeMenu'
import DraftsList from '../components/DraftsList'
import MyBooksPanel from '../components/MyBooksPanel'
import Spinner from '../components/Spinner'
import TabNav from '../components/TabNav'
import { selectAuthStatus } from '../features/auth/authSlice'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import BooksPage from './BooksPage'

const ALL_SCOPES = ['mine', 'collaborators']

function scopesFromParam(value) {
  if (value === 'mine' || value === 'collaborators') {
    return [value]
  }

  return ALL_SCOPES
}

/**
 * Личный стол: свои книги/форки, со-авторские книги и черновики.
 * Набор списков в «Книгах» настраивается шестерёнкой в строке вкладок.
 * Гостю показываем общий каталог — личные вкладки ему недоступны.
 */
export default function HomePage() {
  const status = useSelector(selectAuthStatus)
  const [searchParams, setSearchParams] = useSearchParams()
  const isDrafts = searchParams.get('tab') === 'drafts'
  const scopes = scopesFromParam(searchParams.get('scope'))
  const onlyCollaborators = scopes.length === 1 && scopes[0] === 'collaborators'
  const tab = isDrafts ? 'drafts' : 'books'

  const authed = status === 'authenticated'
  const pageTitle = isDrafts ? 'Черновики' : onlyCollaborators ? 'Со-авторские книги' : 'Мои книги'
  const subtitle = isDrafts
    ? 'Временные скриншоты рецептов, которые вы ещё не разобрали.'
    : onlyCollaborators
      ? 'Книги других авторов, где вы со-автор и можете помогать с рецептами.'
      : scopes.length > 1
        ? 'Свои книги и форки, а также книги, где вы со-автор.'
        : 'Книги, которые вы создали, и форки чужих публичных книг.'

  useDocumentTitle(authed ? pageTitle : 'Все книги')

  if (status === 'unknown') {
    return <Spinner />
  }

  if (status !== 'authenticated') {
    return <BooksPage />
  }

  const handleScopesChange = (nextScopes) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)

      // у каждого списка своя пагинация, после смены набора начинаем с первой
      next.delete('page')
      next.delete('collabPage')

      if (nextScopes.length === 1) {
        next.set('scope', nextScopes[0])
      } else {
        next.delete('scope')
      }

      return next
    })
  }

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
          {pageTitle}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
      </div>

      <AppearanceHint />

      <div className="mb-4">
        <TabNav
          label="Раздел личного стола"
          activeKey={tab}
          items={[
            {
              key: 'books',
              label: 'Книги',
              to: '/',
              action: isDrafts ? null : (
                <BooksScopeMenu scopes={scopes} onChange={handleScopesChange} />
              ),
            },
            { key: 'drafts', label: 'Черновики', to: '/?tab=drafts' },
          ]}
        />
      </div>

      {isDrafts ? <DraftsList /> : <MyBooksPanel scopes={scopes} />}
    </div>
  )
}
