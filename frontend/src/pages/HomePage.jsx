import { useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import AppearanceHint from '../components/AppearanceHint'
import DraftsList from '../components/DraftsList'
import MyBooksPanel from '../components/MyBooksPanel'
import Spinner from '../components/Spinner'
import TabNav from '../components/TabNav'
import { selectAuthStatus } from '../features/auth/authSlice'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import BooksPage from './BooksPage'

/**
 * Личный стол: свои книги/форки и черновики.
 * Гостю показываем общий каталог — личные вкладки ему недоступны.
 */
export default function HomePage() {
  const status = useSelector(selectAuthStatus)
  const [searchParams] = useSearchParams()
  const isDrafts = searchParams.get('tab') === 'drafts'
  const tab = isDrafts ? 'drafts' : 'books'

  const authed = status === 'authenticated'

  useDocumentTitle(authed ? (isDrafts ? 'Черновики' : 'Мои книги') : 'Все книги')

  if (status === 'unknown') {
    return <Spinner />
  }

  if (status !== 'authenticated') {
    return <BooksPage />
  }

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
          {isDrafts ? 'Черновики' : 'Мои книги'}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isDrafts
            ? 'Временные скриншоты рецептов, которые вы ещё не разобрали.'
            : 'Книги, которые вы создали, и форки чужих публичных книг.'}
        </p>
      </div>

      <AppearanceHint />

      <div className="mb-4">
        <TabNav
          label="Раздел личного стола"
          activeKey={tab}
          items={[
            { key: 'books', label: 'Книги', to: '/' },
            { key: 'drafts', label: 'Черновики', to: '/?tab=drafts' },
          ]}
        />
      </div>

      {isDrafts ? <DraftsList /> : <MyBooksPanel />}
    </div>
  )
}
