import { lazy, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import { selectAuthStatus } from './features/auth/authSlice'
import { bootstrapSession } from './features/auth/thunks'
import HomePage from './pages/HomePage'
import BooksPage from './pages/BooksPage'
// главная остаётся в основном чанке, остальные страницы грузятся по требованию
const BookFormPage = lazy(() => import('./pages/BookFormPage'))
const BookPage = lazy(() => import('./pages/BookPage'))
const AdminCategoriesPage = lazy(() => import('./pages/AdminCategoriesPage'))
const AdminUsersPage = lazy(() => import('./pages/AdminUsersPage'))
const FavoritesPage = lazy(() => import('./pages/FavoritesPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const ProposalPage = lazy(() => import('./pages/ProposalPage'))
const RecipeDraftPage = lazy(() => import('./pages/RecipeDraftPage'))
const RecipeDraftsPage = lazy(() => import('./pages/RecipeDraftsPage'))
const SearchPage = lazy(() => import('./pages/SearchPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const RecipeFormPage = lazy(() => import('./pages/RecipeFormPage'))
const RecipePage = lazy(() => import('./pages/RecipePage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const TagPage = lazy(() => import('./pages/TagPage'))
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage'))

export default function App() {
  const dispatch = useDispatch()
  const status = useSelector(selectAuthStatus)

  useEffect(() => {
    // сессия живёт в refresh-cookie: пробуем восстановить её один раз при старте
    if (status === 'unknown') {
      dispatch(bootstrapSession())
    }
  }, [dispatch, status])

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="catalog" element={<BooksPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="books/:id" element={<BookPage />} />
        <Route path="recipes/:id" element={<RecipePage />} />
        <Route path="tags/:tagId" element={<TagPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="verify-email" element={<VerifyEmailPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="books/new" element={<BookFormPage />} />
          <Route path="books/:id/edit" element={<BookFormPage />} />
          <Route path="recipes/new" element={<RecipeFormPage />} />
          <Route path="recipes/:id/edit" element={<RecipeFormPage />} />
          <Route path="recipes/:id/propose" element={<RecipeFormPage propose />} />
          <Route path="proposals/:id" element={<ProposalPage />} />
          <Route path="recipe-drafts" element={<RecipeDraftsPage />} />
          <Route path="recipe-drafts/:id" element={<RecipeDraftPage />} />
          <Route path="favorites" element={<FavoritesPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="admin/users" element={<AdminUsersPage />} />
          <Route path="admin/categories" element={<AdminCategoriesPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
