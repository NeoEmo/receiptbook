import { useState } from 'react'
import { useDispatch } from 'react-redux'
import {
  useBlockUserMutation,
  useGetAdminUsersQuery,
  useResetUserPasswordMutation,
  useUnblockUserMutation,
  useUpdateUserRoleMutation,
} from '../api/adminApi'
import AdminOnly from '../components/AdminOnly'
import AdminTabs from '../components/AdminTabs'
import BlockUserDialog from '../components/BlockUserDialog'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import ErrorBanner from '../components/ErrorBanner'
import Pagination from '../components/Pagination'
import SelectInput from '../components/SelectInput'
import Spinner from '../components/Spinner'
import TemporaryPasswordDialog from '../components/TemporaryPasswordDialog'
import { pushToast } from '../features/toast/toastSlice'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { isUserBlocked } from '../utils/admin'
import { getApiErrorMessage } from '../utils/errors'
import { formatDateTime, formatInstant } from '../utils/format'

const PAGE_SIZE = 20

function AdminUsersContent() {
  const dispatch = useDispatch()
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState(1)

  const [roleTarget, setRoleTarget] = useState(null)
  const [roleError, setRoleError] = useState('')
  const [blockTarget, setBlockTarget] = useState(null)
  const [blockError, setBlockError] = useState('')
  const [passwordInfo, setPasswordInfo] = useState(null)
  const [actionError, setActionError] = useState('')

  useDocumentTitle('Пользователи — админка')

  const { data, isLoading, isFetching, error, refetch } = useGetAdminUsersQuery({
    page,
    size: PAGE_SIZE,
    q: search,
    role,
  })
  const [updateRole, { isLoading: isRoleSaving }] = useUpdateUserRoleMutation()
  const [blockUser, { isLoading: isBlocking }] = useBlockUserMutation()
  const [unblockUser] = useUnblockUserMutation()
  const [resetPassword] = useResetUserPasswordMutation()

  const users = data?.items ?? []

  const handleSearch = (event) => {
    event.preventDefault()
    setSearch(searchInput.trim())
    setPage(1)
  }

  const handleResetSearch = () => {
    setSearchInput('')
    setSearch('')
    setPage(1)
  }

  const handleRoleConfirm = async () => {
    if (!roleTarget) {
      return
    }

    setRoleError('')

    try {
      await updateRole({ id: roleTarget.user.id, role: roleTarget.role }).unwrap()
      dispatch(pushToast('Роль обновлена'))
      setRoleTarget(null)
    } catch (apiError) {
      setRoleError(getApiErrorMessage(apiError))
    }
  }

  const handleBlock = async ({ reason, until }) => {
    if (!blockTarget) {
      return
    }

    setBlockError('')

    try {
      await blockUser({ id: blockTarget.id, reason, until }).unwrap()
      dispatch(pushToast('Пользователь заблокирован'))
      setBlockTarget(null)
    } catch (apiError) {
      setBlockError(getApiErrorMessage(apiError))
    }
  }

  const handleUnblock = async (user) => {
    setActionError('')

    try {
      await unblockUser(user.id).unwrap()
      dispatch(pushToast('Пользователь разблокирован'))
    } catch (apiError) {
      setActionError(getApiErrorMessage(apiError))
    }
  }

  const handleResetPassword = async (user) => {
    setActionError('')

    try {
      const result = await resetPassword(user.id).unwrap()
      setPasswordInfo({ user, password: result.temporaryPassword })
    } catch (apiError) {
      setActionError(getApiErrorMessage(apiError))
    }
  }

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Админка</h1>
      </div>

      <div className="mb-4">
        <AdminTabs active="users" />
      </div>

      <div className="card mb-4">
        <div className="card-body flex flex-col gap-3 sm:flex-row sm:items-end">
          <form className="flex flex-1 flex-col gap-2 sm:flex-row" onSubmit={handleSearch}>
            <input
              className="input"
              type="search"
              placeholder="Имя или email"
              aria-label="Поиск пользователей"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
            <button type="submit" className="btn btn-secondary shrink-0">
              Найти
            </button>
            {search ? (
              <button type="button" className="btn btn-secondary shrink-0" onClick={handleResetSearch}>
                Сбросить
              </button>
            ) : null}
          </form>

          <div className="sm:w-52">
            <label
              htmlFor="admin-role-filter"
              className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Роль
            </label>
            <SelectInput
              id="admin-role-filter"
              value={role}
              onChange={(event) => {
                setRole(event.target.value)
                setPage(1)
              }}
            >
              <option value="">Все</option>
              <option value="USER">Пользователь</option>
              <option value="ADMIN">Администратор</option>
            </SelectInput>
          </div>
        </div>
      </div>

      <ErrorBanner error={error} onRetry={refetch} />

      {actionError ? (
        <p role="alert" className="mb-4 text-sm text-red-600 dark:text-red-400">
          {actionError}
        </p>
      ) : null}

      {isLoading ? <Spinner /> : null}

      {!isLoading && !error && users.length > 0 ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Пользователь</th>
                <th>Роль</th>
                <th>Статус</th>
                <th>Создан</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const blocked = isUserBlocked(user)

                return (
                  <tr key={user.id}>
                    <td className="text-slate-500 dark:text-slate-400">{user.id}</td>
                    <td>
                      <p className="font-medium text-slate-800 dark:text-slate-100">
                        {user.fullName || '—'}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
                    </td>
                    <td>
                      <SelectInput
                        className="w-44"
                        aria-label={`Роль ${user.email}`}
                        value={user.role}
                        onChange={(event) =>
                          setRoleTarget({ user, role: event.target.value })
                        }
                      >
                        <option value="USER">Пользователь</option>
                        <option value="ADMIN">Администратор</option>
                      </SelectInput>
                    </td>
                    <td>
                      <div className="space-y-1">
                        <span
                          className={
                            user.emailVerified
                              ? 'badge bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                              : 'badge bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                          }
                        >
                          {user.emailVerified ? 'Email подтверждён' : 'Email не подтверждён'}
                        </span>

                        {blocked ? (
                          <p className="text-xs text-red-700 dark:text-red-300">
                            Заблокирован
                            {user.blockedUntil
                              ? ` до ${formatInstant(user.blockedUntil)}`
                              : ' бессрочно'}
                            {user.blockReason ? `: ${user.blockReason}` : ''}
                          </p>
                        ) : null}
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-slate-600 dark:text-slate-400">
                      {formatDateTime(user.createdAt)}
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-2">
                        {blocked ? (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => handleUnblock(user)}
                          >
                            Разблокировать
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-secondary text-red-700 dark:text-red-300"
                            onClick={() => {
                              setBlockError('')
                              setBlockTarget(user)
                            }}
                          >
                            Заблокировать
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => handleResetPassword(user)}
                        >
                          Сбросить пароль
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            onChange={setPage}
            disabled={isFetching}
          />
        </div>
      ) : null}

      {!isLoading && !error && users.length === 0 ? (
        <div className="card">
          <EmptyState
            title="Пользователи не найдены"
            description="Попробуйте изменить запрос или сбросить фильтр по роли."
          />
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(roleTarget)}
        title="Сменить роль?"
        description={
          roleTarget
            ? `${roleTarget.user.email} получит роль «${
                roleTarget.role === 'ADMIN' ? 'Администратор' : 'Пользователь'
              }». Все сессии пользователя будут завершены.`
            : ''
        }
        confirmLabel="Сменить"
        busyLabel="Меняем…"
        isBusy={isRoleSaving}
        error={roleError}
        onConfirm={handleRoleConfirm}
        onCancel={() => {
          setRoleTarget(null)
          setRoleError('')
        }}
      />

      <BlockUserDialog
        open={Boolean(blockTarget)}
        user={blockTarget}
        isBusy={isBlocking}
        error={blockError}
        onSubmit={handleBlock}
        onClose={() => {
          setBlockTarget(null)
          setBlockError('')
        }}
      />

      <TemporaryPasswordDialog
        open={Boolean(passwordInfo)}
        user={passwordInfo?.user}
        password={passwordInfo?.password ?? ''}
        onClose={() => setPasswordInfo(null)}
      />
    </div>
  )
}

export default function AdminUsersPage() {
  return (
    <AdminOnly>
      <AdminUsersContent />
    </AdminOnly>
  )
}
