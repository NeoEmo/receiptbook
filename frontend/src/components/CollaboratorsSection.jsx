import { useState } from 'react'
import { useDispatch } from 'react-redux'
import {
  useAddCollaboratorMutation,
  useGetCollaboratorsQuery,
  useRemoveCollaboratorMutation,
  useUpdateCollaboratorMutation,
} from '../api/collaboratorsApi'
import { pushToast } from '../features/toast/toastSlice'
import { flagsToPermissions, permissionLabels, permissionsToFlags } from '../utils/collaborators'
import { getApiErrorMessage } from '../utils/errors'
import { canManageCollaborators } from '../utils/permissions'
import ConfirmDialog from './ConfirmDialog'
import EmptyState from './EmptyState'
import ErrorBanner from './ErrorBanner'
import Spinner from './Spinner'

function PermissionCheckbox({ label, checked, disabled, onChange }) {
  return (
    <label className="flex items-center gap-1.5 text-sm text-slate-700 dark:text-slate-300">
      <input
        type="checkbox"
        className="h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-300 disabled:opacity-60 dark:border-slate-600"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
      />
      {label}
    </label>
  )
}

/**
 * Список со-авторов и управление правами. Виден только владельцу и администратору.
 * @param {{book: {id: number, title: string, canManageCollaborators?: boolean}}} props
 */
export default function CollaboratorsSection({ book }) {
  const dispatch = useDispatch()
  const canManage = canManageCollaborators(book)

  const { data: collaborators = [], isLoading, error, refetch } = useGetCollaboratorsQuery(
    book?.id,
    { skip: !book?.id || !canManage },
  )
  const [addCollaborator, { isLoading: isAdding }] = useAddCollaboratorMutation()
  const [updateCollaborator] = useUpdateCollaboratorMutation()
  const [removeCollaborator, { isLoading: isRemoving }] = useRemoveCollaboratorMutation()

  const [newEmail, setNewEmail] = useState('')
  const [newFlags, setNewFlags] = useState({ write: true, canDelete: false })
  const [addError, setAddError] = useState('')
  const [rowError, setRowError] = useState('')
  const [rowBusyId, setRowBusyId] = useState(null)
  const [removeTarget, setRemoveTarget] = useState(null)
  const [removeError, setRemoveError] = useState('')

  if (!book || !canManage) {
    return null
  }

  const handleAdd = async (event) => {
    event.preventDefault()
    setAddError('')

    const email = newEmail.trim()

    if (!email) {
      setAddError('Введите email пользователя')
      return
    }

    try {
      await addCollaborator({
        bookId: book.id,
        email,
        permissions: flagsToPermissions(newFlags),
      }).unwrap()
      dispatch(pushToast('Со-автор добавлен'))
      setNewEmail('')
      setNewFlags({ write: true, canDelete: false })
    } catch (apiError) {
      setAddError(getApiErrorMessage(apiError))
    }
  }

  const handleToggle = async (collaborator, field) => {
    const flags = permissionsToFlags(collaborator.permissions)
    const nextFlags = { ...flags, [field]: !flags[field] }

    setRowError('')
    setRowBusyId(collaborator.id)

    try {
      await updateCollaborator({
        bookId: book.id,
        collaboratorId: collaborator.id,
        permissions: flagsToPermissions(nextFlags),
      }).unwrap()
      dispatch(pushToast('Права обновлены'))
    } catch (apiError) {
      setRowError(getApiErrorMessage(apiError))
    } finally {
      setRowBusyId(null)
    }
  }

  const handleRemove = async () => {
    if (!removeTarget) {
      return
    }

    setRemoveError('')

    try {
      await removeCollaborator({ bookId: book.id, collaboratorId: removeTarget.id }).unwrap()
      dispatch(pushToast('Со-автор убран'))
      setRemoveTarget(null)
    } catch (apiError) {
      setRemoveError(getApiErrorMessage(apiError))
    }
  }

  return (
    <section className="mt-8">
      <div className="mb-3">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Со-авторы</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Со-авторы видят книгу в своём списке и могут менять её рецепты. Чтение есть всегда,
          редактирование и удаление включаются отдельно.
        </p>
      </div>

      <ErrorBanner error={error} onRetry={refetch} />

      {rowError ? (
        <p role="alert" className="mb-4 text-sm text-red-600 dark:text-red-400">
          {rowError}
        </p>
      ) : null}

      <div className="card mb-4">
        <div className="card-body">
          {isLoading ? <Spinner /> : null}

          {!isLoading && !error && collaborators.length === 0 ? (
            <EmptyState
              title="Со-авторов пока нет"
              description="Добавьте пользователя по email, чтобы он мог помогать с рецептами."
            />
          ) : null}

          {!isLoading && collaborators.length > 0 ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {collaborators.map((collaborator) => {
                const flags = permissionsToFlags(collaborator.permissions)
                const busy = rowBusyId === collaborator.id

                return (
                  <li
                    key={collaborator.id}
                    className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                        {collaborator.fullName || 'Пользователь'}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {collaborator.email}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <PermissionCheckbox label={permissionLabels.READ} checked disabled />
                      <PermissionCheckbox
                        label={permissionLabels.WRITE}
                        checked={flags.write}
                        disabled={busy}
                        onChange={() => handleToggle(collaborator, 'write')}
                      />
                      <PermissionCheckbox
                        label={permissionLabels.DELETE}
                        checked={flags.canDelete}
                        disabled={busy}
                        onChange={() => handleToggle(collaborator, 'canDelete')}
                      />
                      <button
                        type="button"
                        className="text-xs text-red-700 underline-offset-2 hover:underline disabled:opacity-50 dark:text-red-400"
                        disabled={busy}
                        onClick={() => {
                          setRemoveError('')
                          setRemoveTarget(collaborator)
                        }}
                      >
                        Убрать
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : null}
        </div>
      </div>

      <div className="card">
        <form className="card-body space-y-3" onSubmit={handleAdd} noValidate>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Добавить со-автора
          </h3>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="collaborator-email"
                className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Email пользователя
              </label>
              <input
                id="collaborator-email"
                className="input"
                type="email"
                autoComplete="off"
                placeholder="user@example.com"
                value={newEmail}
                onChange={(event) => {
                  setNewEmail(event.target.value)
                  setAddError('')
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pb-2">
              <PermissionCheckbox label={permissionLabels.READ} checked disabled />
              <PermissionCheckbox
                label={permissionLabels.WRITE}
                checked={newFlags.write}
                disabled={isAdding}
                onChange={() =>
                  setNewFlags((previous) => ({ ...previous, write: !previous.write }))
                }
              />
              <PermissionCheckbox
                label={permissionLabels.DELETE}
                checked={newFlags.canDelete}
                disabled={isAdding}
                onChange={() =>
                  setNewFlags((previous) => ({ ...previous, canDelete: !previous.canDelete }))
                }
              />

              <button type="submit" className="btn btn-primary" disabled={isAdding}>
                {isAdding ? 'Добавляем…' : 'Добавить'}
              </button>
            </div>
          </div>

          {addError ? (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {addError}
            </p>
          ) : null}
        </form>
      </div>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Убрать со-автора?"
        description={
          removeTarget
            ? `${removeTarget.fullName || removeTarget.email} потеряет доступ к книге «${book.title}».`
            : ''
        }
        confirmLabel="Убрать"
        busyLabel="Убираем…"
        isBusy={isRemoving}
        error={removeError}
        onConfirm={handleRemove}
        onCancel={() => {
          setRemoveTarget(null)
          setRemoveError('')
        }}
      />
    </section>
  )
}
