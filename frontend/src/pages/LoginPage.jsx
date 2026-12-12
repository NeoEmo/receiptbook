import { useCallback, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import FormField from '../components/FormField'
import GoogleSignInButton from '../components/GoogleSignInButton'
import PasswordInput from '../components/PasswordInput'
import ResendVerification from '../components/ResendVerification'
import { selectAuthNotice, selectAuthStatus } from '../features/auth/authSlice'
import { loginWithCredentials, loginWithGoogle } from '../features/auth/thunks'
import { useCountdown } from '../hooks/useCountdown'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { getApiErrorMessage, isEmailNotVerified } from '../utils/errors'
import { getRetryAfterSeconds, isRateLimitError } from '../utils/rateLimit'

export default function LoginPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const status = useSelector(selectAuthStatus)
  const storeNotice = useSelector(selectAuthNotice)
  const [values, setValues] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [unverifiedEmail, setUnverifiedEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [seconds, setSeconds] = useCountdown()

  const from = location.state?.from || '/'
  const notice = location.state?.message || storeNotice

  useDocumentTitle('Вход')

  const handleGoogleCredential = useCallback(
    async (idToken) => {
      setError('')
      setIsSubmitting(true)

      try {
        await dispatch(loginWithGoogle(idToken))
        navigate(from, { replace: true })
      } catch (apiError) {
        setError(getApiErrorMessage(apiError))
      } finally {
        setIsSubmitting(false)
      }
    },
    [dispatch, from, navigate],
  )

  if (status === 'authenticated') {
    return <Navigate to={from} replace />
  }

  const change = (field) => (event) => {
    setValues((previous) => ({ ...previous, [field]: event.target.value }))
    setUnverifiedEmail('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setUnverifiedEmail('')

    if (!values.email.trim() || !values.password) {
      setError('Введите email и пароль')
      return
    }

    setIsSubmitting(true)

    try {
      await dispatch(
        loginWithCredentials({ email: values.email.trim(), password: values.password }),
      )
      navigate(from, { replace: true })
    } catch (apiError) {
      setError(getApiErrorMessage(apiError))

      if (isEmailNotVerified(apiError)) {
        setUnverifiedEmail(values.email.trim())
      }

      if (isRateLimitError(apiError)) {
        setSeconds(getRetryAfterSeconds(apiError))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="card">
        <div className="card-body">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Вход</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Войдите, чтобы создавать и редактировать свои рецепты.
          </p>

          {notice ? (
            <p className="mt-4 rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-800 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-200">
              {notice}
            </p>
          ) : null}

          <form className="mt-5 space-y-4" onSubmit={handleSubmit} noValidate>
            <FormField label="Email" htmlFor="login-email" required>
              <input
                id="login-email"
                className="input"
                type="email"
                autoComplete="email"
                value={values.email}
                onChange={change('email')}
              />
            </FormField>

            <FormField label="Пароль" htmlFor="login-password" required>
              <PasswordInput
                id="login-password"
                autoComplete="current-password"
                value={values.password}
                onChange={change('password')}
              />
            </FormField>

            {error ? (
              <p
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
              >
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={isSubmitting || seconds > 0}
            >
              {seconds > 0
                ? `Повторите через ${seconds} с`
                : isSubmitting
                  ? 'Входим…'
                  : 'Войти'}
            </button>
          </form>

          {unverifiedEmail ? (
            <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/60 dark:bg-amber-950/40">
              <p className="text-sm font-medium text-amber-900 dark:text-amber-200">
                Email ещё не подтверждён
              </p>
              <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
                Перейдите по ссылке из письма или запросите новое.
              </p>
              <ResendVerification
                email={unverifiedEmail}
                hint="Письмо придёт на этот адрес, если аккаунт существует."
              />
            </div>
          ) : null}

          <GoogleSignInButton onCredential={handleGoogleCredential} disabled={isSubmitting} />

          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            Нет аккаунта? <Link to="/register">Зарегистрируйтесь</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
