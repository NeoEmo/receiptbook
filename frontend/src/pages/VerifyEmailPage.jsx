import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useSearchParams } from 'react-router-dom'
import { useVerifyEmailMutation } from '../api/authApi'
import ResendVerification from '../components/ResendVerification'
import Spinner from '../components/Spinner'
import { selectAuthStatus } from '../features/auth/authSlice'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { getApiErrorMessage } from '../utils/errors'

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [verifyEmail] = useVerifyEmailMutation()
  const status = useSelector(selectAuthStatus)
  const [state, setState] = useState(token ? 'loading' : 'missing')
  const [error, setError] = useState('')
  const verifiedTokenRef = useRef('')

  useDocumentTitle('Подтверждение email')

  useEffect(() => {
    if (!token || verifiedTokenRef.current === token) {
      return
    }

    verifiedTokenRef.current = token
    setState('loading')
    setError('')

    verifyEmail(token)
      .unwrap()
      .then(() => setState('success'))
      .catch((apiError) => {
        setError(getApiErrorMessage(apiError))
        setState('error')
      })
  }, [token, verifyEmail])

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="card">
        <div className="card-body">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Подтверждение email
          </h1>

          {state === 'loading' ? (
            <>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Проверяем ссылку из письма…
              </p>
              <Spinner label="Подтверждаем email…" />
            </>
          ) : null}

          {state === 'success' ? (
            <>
              <p
                role="status"
                className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
              >
                Email подтверждён. Теперь можно войти в аккаунт.
              </p>
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                {status === 'authenticated' ? (
                  <Link to="/profile">Перейти в профиль</Link>
                ) : (
                  <Link to="/login" state={{ message: 'Email подтверждён. Теперь можно войти.' }}>
                    Войти
                  </Link>
                )}
              </p>
            </>
          ) : null}

          {state === 'error' ? (
            <>
              <p
                role="alert"
                className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
              >
                {error}
              </p>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                Запросите новое письмо — ссылка в старом могла устареть.
              </p>
              <ResendVerification hint="Письмо придёт на этот адрес, если аккаунт существует." />
            </>
          ) : null}

          {state === 'missing' ? (
            <>
              <p
                role="alert"
                className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
              >
                В ссылке нет токена подтверждения. Откройте ссылку из письма целиком
                или запросите новое письмо.
              </p>
              <ResendVerification hint="Письмо придёт на этот адрес, если аккаунт существует." />
            </>
          ) : null}

          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            <Link to="/login">Вернуться ко входу</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
