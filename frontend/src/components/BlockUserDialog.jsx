import { useEffect, useState } from 'react'
import { blockDurations, blockUntil } from '../utils/admin'
import FormField from './FormField'
import Modal from './Modal'
import SelectInput from './SelectInput'

/**
 * Модалка блокировки: причина обязательна, срок выбирается пресетом.
 * @param {object} props
 * @param {boolean} props.open
 * @param {object|null} props.user
 * @param {boolean} [props.isBusy]
 * @param {string} [props.error]
 * @param {(payload: {reason: string, until: string|null}) => void} props.onSubmit
 * @param {() => void} props.onClose
 */
export default function BlockUserDialog({ open, user, isBusy = false, error, onSubmit, onClose }) {
  const [reason, setReason] = useState('')
  const [preset, setPreset] = useState('7')
  const [localError, setLocalError] = useState('')

  useEffect(() => {
    if (open) {
      setReason('')
      setPreset('7')
      setLocalError('')
    }
  }, [open, user?.id])

  const handleSubmit = (event) => {
    event.preventDefault()

    const value = reason.trim()

    if (!value) {
      setLocalError('Укажите причину блокировки')
      return
    }

    const duration = blockDurations.find((item) => item.value === preset)
    onSubmit({ reason: value, until: blockUntil(duration?.days ?? null) })
  }

  return (
    <Modal open={open} title="Заблокировать пользователя" onClose={onClose}>
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {user?.fullName || 'Пользователь'} {user?.email ? `(${user.email})` : ''} не сможет войти
          в аккаунт до окончания срока.
        </p>

        <FormField label="Причина" htmlFor="block-reason" required error={localError}>
          <textarea
            id="block-reason"
            className={`input ${localError ? 'input-invalid' : ''}`}
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value)
              setLocalError('')
            }}
          />
        </FormField>

        <FormField label="Срок" htmlFor="block-duration">
          <SelectInput
            id="block-duration"
            value={preset}
            onChange={(event) => setPreset(event.target.value)}
          >
            {blockDurations.map((duration) => (
              <option key={duration.value} value={duration.value}>
                {duration.label}
              </option>
            ))}
          </SelectInput>
        </FormField>

        {error ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn btn-secondary" disabled={isBusy} onClick={onClose}>
            Отмена
          </button>
          <button
            type="submit"
            className="btn bg-red-700 text-white hover:bg-red-800 disabled:opacity-60"
            disabled={isBusy}
          >
            {isBusy ? 'Блокируем…' : 'Заблокировать'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
