import { Navigate } from 'react-router-dom'

/**
 * Список черновиков переехал во вкладку личного стола.
 * Оставляем редирект для старых ссылок; детальная страница осталась прежней.
 */
export default function RecipeDraftsPage() {
  return <Navigate to="/?tab=drafts" replace />
}
