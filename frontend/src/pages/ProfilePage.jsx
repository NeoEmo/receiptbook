import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { useUpdateMeMutation } from '../api/authApi'
import { baseApi } from '../api/baseApi'
import ConfirmDialog from '../components/ConfirmDialog'
import DataSection from '../components/DataSection'
import FormField from '../components/FormField'
import PasswordInput from '../components/PasswordInput'
import ResendVerification from '../components/ResendVerification'
import { endSession, selectUser, setNotice, setUser } from '../features/auth/authSlice'
import { logoutEverywhere } from '../features/auth/thunks'
import FontPicker from '../components/FontPicker'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useFontSettings } from '../hooks/useFontSettings'
import { getApiErrorMessage } from '../utils/errors'
import { labelOf, roleLabels } from '../utils/labels'

export default function ProfilePage() {
  const user = useSelector(selectUser)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [updateMe, { isLoading }] = useUpdateMeMutation()

  useDocumentTitle('Профиль')

  const [values, setValues] = useState({
    fullName: user?.fullName ?? '',
    email: user?.email ?? '',
    password: '',
    currentPassword: '',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showLogoutAll, setShowLogoutAll] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const { settings: fontSettings, setGlobalFont } = useFontSettings()

  const change = (field) => (event) => {
    setValues((previous) => ({ ...previous, [field]: event.target.value }))
    setSuccess('')
  }

  const passwordless = user?.hasPassword === false
  const emailChanged = values.email.trim() !== (user?.email ?? '')
  const passwordFilled = values.password !== ''
  const credentialsChanged = emailChanged || passwordFilled

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    const body = {}
    const fullName = values.fullName.trim()
    const fullNameChanged = fullName !== (user?.fullName ?? '')

    if (fullNameChanged) {
      if (!fullName) {
        setError('Имя не может быть пустым')
        return
      }
      body.fullName = fullName
    }

    if (emailChanged) {
      if (!values.email.trim()) {
        setError('Email не может быть пустым')
        return
      }
      body.email = values.email.trim()
    }

    if (passwordFilled) {
      if (values.password.length < 8) {
        setError('Новый пароль должен быть не короче 8 символов')
        return
      }
      body.password = values.password
    }

    if (credentialsChanged && !passwordless && !values.currentPassword) {
      setError('Чтобы изменить email или пароль, введите текущий пароль')
      return
    }

    if (!Object.keys(body).length) {
      setError('Изменений нет')
      return
    }

    if (credentialsChanged && !passwordless) {
      body.currentPassword = values.currentPassword
    }

    try {
      const updated = await updateMe(body).unwrap()

      if (credentialsChanged) {
        // бэкенд отзывает все refresh-токены, поэтому нужен повторный вход
        dispatch(endSession())
        dispatch(baseApi.util.resetApiState())
        dispatch(
          setNotice(
            emailChanged
              ? 'Email изменён. Мы отправили письмо для подтверждения — войдите заново и подтвердите новый адрес.'
              : 'Данные для входа изменены. Войдите заново.',
          ),
        )
        navigate('/login', { replace: true })
        return
      }

      dispatch(setUser(updated))
      setValues((previous) => ({ ...previous, password: '', currentPassword: '' }))
      setSuccess('Профиль обновлён')
    } catch (apiError) {
      setError(getApiErrorMessage(apiError))
    }
  }

  const handleLogoutAll = async () => {
    setIsLoggingOut(true)

    try {
      await dispatch(logoutEverywhere())
      setShowLogoutAll(false)
      navigate('/login', { replace: true })
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="card">
        <div className="card-body">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Профиль</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {labelOf(roleLabels, user?.role, 'Пользователь')}
            {user?.email ? ` · ${user.email}` : ''}
          </p>

          {user?.emailVerified === false ? (
            <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/60 dark:bg-amber-950/40">
              <p className="text-sm font-medium text-amber-900 dark:text-amber-200">
                Email не подтверждён
              </p>
              <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
                Подтвердите адрес, чтобы не потерять доступ к аккаунту.
              </p>
              <ResendVerification
                email={user?.email ?? ''}
                hint="Письмо придёт на этот адрес, если аккаунт существует."
              />
            </div>
          ) : null}

          <form className="mt-5 space-y-4" onSubmit={handleSubmit} noValidate>
            <FormField label="Имя" htmlFor="profile-full-name" required>
              <input
                id="profile-full-name"
                className="input"
                type="text"
                autoComplete="name"
                value={values.fullName}
                onChange={change('fullName')}
              />
            </FormField>

            <FormField
              label="Email"
              htmlFor="profile-email"
              required
              hint={
                emailChanged
                  ? passwordless
                    ? 'После смены придётся войти заново и подтвердить новый адрес.'
                    : 'Потребуется текущий пароль; после смены придётся войти заново и подтвердить новый адрес.'
                  : undefined
              }
            >
              <input
                id="profile-email"
                className="input"
                type="email"
                autoComplete="email"
                value={values.email}
                onChange={change('email')}
              />
            </FormField>

            <FormField
              label={passwordless ? 'Пароль' : 'Новый пароль'}
              htmlFor="profile-password"
              hint={
                passwordless
                  ? 'Аккаунт создан через Google. Задайте пароль, чтобы входить по email.'
                  : 'Оставьте пустым, чтобы не менять. Минимум 8 символов.'
              }
            >
              <PasswordInput
                id="profile-password"
                autoComplete="new-password"
                value={values.password}
                onChange={change('password')}
              />
            </FormField>

            {credentialsChanged && !passwordless ? (
              <FormField
                label="Текущий пароль"
                htmlFor="profile-current-password"
                hint="Нужен для смены email или пароля."
              >
                <PasswordInput
                  id="profile-current-password"
                  autoComplete="current-password"
                  value={values.currentPassword}
                  onChange={change('currentPassword')}
                />
              </FormField>
            ) : null}

            {error ? (
              <p
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
              >
                {error}
              </p>
            ) : null}

            {success ? (
              <p
                role="status"
                className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
              >
                {success}
              </p>
            ) : null}

            <button type="submit" className="btn btn-primary" disabled={isLoading}>
              {isLoading ? 'Сохраняем…' : 'Сохранить'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Сессии</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Если вы входили на чужом устройстве, завершите все сессии. Текущая тоже закроется.
            </p>
            <button
              type="button"
              className="btn btn-secondary mt-3"
              onClick={() => {
                setShowLogoutAll(true)
              }}
            >
              Выйти на всех устройствах
            </button>
          </div>

          <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Чтение</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Шрифт текста книг и рецептов по умолчанию. На странице книги или рецепта можно
              выбрать отдельный шрифт.
            </p>
            <div className="mt-3">
              <FontPicker value={fontSettings.global} onChange={setGlobalFont} />
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Настройка хранится в этом браузере.
            </p>
          </div>

          <DataSection />

          {user?.role === 'ADMIN' ? (
            <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Админка</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Управление пользователями и категориями рецептов.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link to="/admin/users" className="btn btn-secondary">
                  Пользователи
                </Link>
                <Link to="/admin/categories" className="btn btn-secondary">
                  Категории
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={showLogoutAll}
        title="Выйти на всех устройствах?"
        description="Все сессии, включая текущую, будут завершены. Чтобы продолжить, придётся войти заново."
        confirmLabel="Выйти везде"
        busyLabel="Выходим…"
        isBusy={isLoggingOut}
        onConfirm={handleLogoutAll}
        onCancel={() => setShowLogoutAll(false)}
      />
    </div>
  )
}
