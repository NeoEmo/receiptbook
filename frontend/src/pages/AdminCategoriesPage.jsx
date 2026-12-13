import { useState } from 'react'
import { useDispatch } from 'react-redux'
import {
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useUpdateCategoryMutation,
} from '../api/adminApi'
import { useGetCategoriesQuery } from '../api/dictionariesApi'
import AdminOnly from '../components/AdminOnly'
import AdminTabs from '../components/AdminTabs'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import ErrorBanner from '../components/ErrorBanner'
import FormField from '../components/FormField'
import Modal from '../components/Modal'
import Spinner from '../components/Spinner'
import { pushToast } from '../features/toast/toastSlice'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { getApiErrorMessage } from '../utils/errors'

function AdminCategoriesContent() {
  const dispatch = useDispatch()
  const { data: categories = [], isLoading, error, refetch } = useGetCategoriesQuery()
  const [createCategory, { isLoading: isCreating }] = useCreateCategoryMutation()
  const [updateCategory, { isLoading: isUpdating }] = useUpdateCategoryMutation()
  const [deleteCategory, { isLoading: isDeleting }] = useDeleteCategoryMutation()

  const [name, setName] = useState('')
  const [createError, setCreateError] = useState('')
  const [renameTarget, setRenameTarget] = useState(null)
  const [renameName, setRenameName] = useState('')
  const [renameError, setRenameError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  useDocumentTitle('Категории — админка')

  const handleCreate = async (event) => {
    event.preventDefault()
    setCreateError('')

    const value = name.trim()

    if (!value) {
      setCreateError('Введите название категории')
      return
    }

    try {
      await createCategory(value).unwrap()
      dispatch(pushToast('Категория создана'))
      setName('')
    } catch (apiError) {
      setCreateError(getApiErrorMessage(apiError))
    }
  }

  const openRename = (category) => {
    setRenameTarget(category)
    setRenameName(category.name)
    setRenameError('')
  }

  const handleRename = async (event) => {
    event.preventDefault()

    if (!renameTarget) {
      return
    }

    const value = renameName.trim()

    if (!value) {
      setRenameError('Введите название категории')
      return
    }

    if (value === renameTarget.name) {
      setRenameTarget(null)
      return
    }

    setRenameError('')

    try {
      await updateCategory({ id: renameTarget.id, name: value }).unwrap()
      dispatch(pushToast('Категория переименована'))
      setRenameTarget(null)
    } catch (apiError) {
      setRenameError(getApiErrorMessage(apiError))
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) {
      return
    }

    setDeleteError('')

    try {
      await deleteCategory(deleteTarget.id).unwrap()
      dispatch(pushToast('Категория удалена'))
      setDeleteTarget(null)
    } catch (apiError) {
      setDeleteError(getApiErrorMessage(apiError))
    }
  }

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Админка</h1>
      </div>

      <div className="mb-4">
        <AdminTabs active="categories" />
      </div>

      <div className="card mb-4">
        <form className="card-body space-y-3" onSubmit={handleCreate} noValidate>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Новая категория
          </h2>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              className="input"
              type="text"
              placeholder="Например, Десерты"
              aria-label="Название новой категории"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setCreateError('')
              }}
            />
            <button type="submit" className="btn btn-primary shrink-0" disabled={isCreating}>
              {isCreating ? 'Создаём…' : 'Создать'}
            </button>
          </div>

          {createError ? (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {createError}
            </p>
          ) : null}
        </form>
      </div>

      <ErrorBanner error={error} onRetry={refetch} />

      {isLoading ? <Spinner /> : null}

      {!isLoading && !error && categories.length > 0 ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Название</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.id}>
                  <td className="text-slate-500 dark:text-slate-400">{category.id}</td>
                  <td className="font-medium text-slate-800 dark:text-slate-100">
                    {category.name}
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => openRename(category)}
                      >
                        Переименовать
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary text-red-700 dark:text-red-300"
                        onClick={() => {
                          setDeleteError('')
                          setDeleteTarget(category)
                        }}
                      >
                        Удалить
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {!isLoading && !error && categories.length === 0 ? (
        <div className="card">
          <EmptyState
            title="Категорий пока нет"
            description="Создайте первую категорию — она появится в форме рецепта."
          />
        </div>
      ) : null}

      <Modal
        open={Boolean(renameTarget)}
        title="Переименовать категорию"
        onClose={() => setRenameTarget(null)}
      >
        <form className="space-y-4" onSubmit={handleRename} noValidate>
          <FormField label="Название" htmlFor="rename-category" required error={renameError}>
            <input
              id="rename-category"
              className={`input ${renameError ? 'input-invalid' : ''}`}
              type="text"
              value={renameName}
              onChange={(event) => {
                setRenameName(event.target.value)
                setRenameError('')
              }}
            />
          </FormField>

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isUpdating}
              onClick={() => setRenameTarget(null)}
            >
              Отмена
            </button>
            <button type="submit" className="btn btn-primary" disabled={isUpdating}>
              {isUpdating ? 'Сохраняем…' : 'Сохранить'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить категорию?"
        description={
          deleteTarget
            ? `Категория «${deleteTarget.name}» будет удалена. Удалить можно только категорию без рецептов.`
            : ''
        }
        isBusy={isDeleting}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => {
          setDeleteTarget(null)
          setDeleteError('')
        }}
      />
    </div>
  )
}

export default function AdminCategoriesPage() {
  return (
    <AdminOnly>
      <AdminCategoriesContent />
    </AdminOnly>
  )
}
