import { useCallback, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useGetPublicConfigQuery } from '../api/configApi'
import FormField from '../components/FormField'
import GoogleSignInButton from '../components/GoogleSignInButton'
import PasswordInput from '../components/PasswordInput'
import ResendVerification from '../components/ResendVerification'
import { selectAuthStatus } from '../features/auth/authSlice'
import { loginWithGoogle, registerAccount } from '../features/auth/thunks'
import { useCountdown } from '../hooks/useCountdown'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { getApiErrorMessage } from '../utils/errors'
import { getRetryAfterSeconds, isRateLimitError } from '../utils/rateLimit'

const EMPTY_FORM = { fullName: '', email: '', password: '', confirmPassword: '' }

export default function RegisterPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const status = useSelector(selectAuthStatus)
  const [values, setValues] = useState(EMPTY_FORM)
  const [registered, setRegistered] = useState(null)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [seconds, setSeconds] = useCountdown()
  const { data: publicConfig } = useGetPublicConfigQuery()

  useDocumentTitle('Регистрация')

  if (status === 'authenticated') {
    return <Navigate to="/" replace />
  }

  const change = (field) => (event) => {
    setValues((previous) => ({ ...previous, [field]: event.target.value }))
  }

  const handleGoogleCredential = useCallback(
    async (idToken) => {
      setError('')
      setIsSubmitting(true)

      try {
        await dispatch(loginWithGoogle(idToken))
        navigate('/', { replace: true })
      } catch (apiError) {
        setError(getApiErrorMessage(apiError))
      } finally {
        setIsSubmitting(false)
      }
    },
    [dispatch, navigate],
  )

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!values.fullName.trim() || !values.email.trim()) {
      setError('Заполните имя и email')
      return
    }

    if (values.password.length < 8) {
      setError('Пароль должен быть не короче 8 символов')
      return
    }

    if (values.password !== values.confirmPassword) {
      setError('Пароли не совпадают')
      return
    }

    setIsSubmitting(true)

    try {
      const created = await dispatch(
        registerAccount({
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          password: values.password,
        }),
      )
      setRegistered({
        email: values.email.trim(),
        verified: Boolean(created?.emailVerified),
      })
      setValues(EMPTY_FORM)
    } catch (apiError) {
      setError(getApiErrorMessage(apiError))
      if (isRateLimitError(apiError)) {
        setSeconds(getRetryAfterSeconds(apiError))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (registered) {
    const { email, verified } = registered

    return (
      <div className="mx-auto w-full max-w-md">
        <div className="card">
          <div className="card-body">
            <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {verified ? 'Аккаунт создан' : 'Проверьте почту'}
            </h1>

            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {verified ? (
                <>
                  Аккаунт создан для{' '}
                  <span className="font-medium text-slate-900 dark:text-slate-100">{email}</span>.
                  Подтверждение email в этой сборке не требуется — можно войти.
                </>
              ) : (
                <>
                  Аккаунт создан. Мы отправили письмо на{' '}
                  <span className="font-medium text-slate-900 dark:text-slate-100">{email}</span>.
                  Перейдите по ссылке из письма, чтобы подтвердить email, затем войдите.
                </>
              )}
            </p>

            {!verified ? (
              <ResendVerification
                email={email}
                hint="Письмо не пришло? Проверьте папку «Спам» или отправьте ещё раз."
              />
            ) : null}

            <p className="mt-4 rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-100">
              Включён стиль «Классика». Если он кажется ярким, после входа откройте
              «Настройки → Стиль» и выберите «Бумагу».
            </p>

            {!verified && publicConfig?.mailpitUrl ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Локально письма видны в Mailpit:{' '}
                <a href={publicConfig.mailpitUrl} target="_blank" rel="noreferrer">
                  {publicConfig.mailpitUrl}
                </a>
                .
              </p>
            ) : null}

            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              {verified ? (
                <Link to="/login" className="btn btn-primary">
                  Войти
                </Link>
              ) : (
                <>
                  Уже подтвердили? <Link to="/login">Войдите</Link>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="card">
        <div className="card-body">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Регистрация</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Аккаунт нужен, чтобы добавлять книги и рецепты. После регистрации подтвердите email.
          </p>

          <form className="mt-5 space-y-4" onSubmit={handleSubmit} noValidate>
            <FormField label="Имя" htmlFor="register-full-name" required>
              <input
                id="register-full-name"
                className="input"
                type="text"
                autoComplete="name"
                value={values.fullName}
                onChange={change('fullName')}
              />
            </FormField>

            <FormField label="Email" htmlFor="register-email" required>
              <input
                id="register-email"
                className="input"
                type="email"
                autoComplete="email"
                value={values.email}
                onChange={change('email')}
              />
            </FormField>

            <FormField
              label="Пароль"
              htmlFor="register-password"
              required
              hint="Минимум 8 символов"
            >
              <PasswordInput
                id="register-password"
                autoComplete="new-password"
                value={values.password}
                onChange={change('password')}
              />
            </FormField>

            <FormField label="Пароль ещё раз" htmlFor="register-confirm" required>
              <PasswordInput
                id="register-confirm"
                autoComplete="new-password"
                value={values.confirmPassword}
                onChange={change('confirmPassword')}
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
                  ? 'Создаём аккаунт…'
                  : 'Зарегистрироваться'}
            </button>
          </form>

          <GoogleSignInButton onCredential={handleGoogleCredential} disabled={isSubmitting} />

          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            Уже есть аккаунт? <Link to="/login">Войдите</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
