import { useState } from 'react'
import Modal from './Modal'

/**
 * Временный пароль после сброса: показывается один раз, есть копирование.
 * @param {object} props
 * @param {boolean} props.open
 * @param {object|null} props.user
 * @param {string} props.password
 * @param {() => void} props.onClose
 */
export default function TemporaryPasswordDialog({ open, user, password, onClose }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(password)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Modal open={open} title="Временный пароль" onClose={onClose}>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Пароль для {user?.email || 'пользователя'} показывается один раз. Передайте его
        пользователю: при следующем сбросе он изменится.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <code className="select-all rounded-md bg-slate-100 px-3 py-2 font-mono text-sm text-slate-900 dark:bg-slate-800 dark:text-slate-100">
          {password}
        </code>
        <button type="button" className="btn btn-secondary" onClick={handleCopy}>
          {copied ? 'Скопировано' : 'Скопировать'}
        </button>
      </div>

      <div className="flex justify-end">
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Понятно
        </button>
      </div>
    </Modal>
  )
}
