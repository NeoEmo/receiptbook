import { useEffect, useId, useState } from 'react'
import { useResendVerificationMutation } from '../api/authApi'
import { useCountdown } from '../hooks/useCountdown'
import { getApiErrorMessage } from '../utils/errors'
import { getRetryAfterSeconds, isRateLimitError } from '../utils/rateLimit'
import FormField from './FormField'

/**
 * Повторная отправка письма подтверждения email.
 * @param {object} props
 * @param {string} [props.email] предзаполненный адрес
 * @param {string} [props.hint] пояснение под полем
 */
export default function ResendVerification({ email = '', hint }) {
  const inputId = useId()
  const [value, setValue] = useState(email)
  const [resend, { isLoading }] = useResendVerificationMutation()
  const [seconds, setSeconds] = useCountdown()
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setValue(email)
  }, [email])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setStatus('')

    const target = value.trim()

    if (!target) {
      setError('Укажите email')
      return
    }

    try {
      await resend(target).unwrap()
      setStatus('Если адрес зарегистрирован и ещё не подтверждён, письмо отправлено.')
      setSeconds(60)
    } catch (apiError) {
      setError(getApiErrorMessage(apiError))
      if (isRateLimitError(apiError)) {
        setSeconds(getRetryAfterSeconds(apiError))
      }
    }
  }

  return (
    <form className="mt-4 space-y-3" onSubmit={handleSubmit} noValidate>
      <FormField label="Email" htmlFor={inputId} hint={hint}>
        <input
          id={inputId}
          className="input"
          type="email"
          autoComplete="email"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </FormField>

      <button type="submit" className="btn btn-secondary w-full" disabled={isLoading || seconds > 0}>
        {isLoading
          ? 'Отправляем…'
          : seconds > 0
            ? `Отправить ещё раз через ${seconds} с`
            : 'Отправить письмо ещё раз'}
      </button>

      {status ? (
        <p
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {status}
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          {error}
        </p>
      ) : null}
    </form>
  )
}
