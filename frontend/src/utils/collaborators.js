export const permissionLabels = {
  READ: 'Чтение',
  WRITE: 'Редактирование',
  DELETE: 'Удаление',
}

// WRITE и DELETE неявно дают чтение, поэтому READ в запросе есть всегда
const PERMISSION_ORDER = ['READ', 'WRITE', 'DELETE']

/**
 * Флаги чекбоксов для формы.
 * @param {string[]|undefined} permissions права со-автора
 * @returns {{write: boolean, canDelete: boolean}}
 */
export function permissionsToFlags(permissions) {
  const list = permissions ?? []

  return {
    write: list.includes('WRITE'),
    canDelete: list.includes('DELETE'),
  }
}

/**
 * Набор прав для API: READ + отмеченные WRITE/DELETE.
 * @param {{write?: boolean, canDelete?: boolean}} flags
 * @returns {string[]}
 */
export function flagsToPermissions({ write = false, canDelete = false } = {}) {
  const permissions = new Set(['READ'])

  if (write) {
    permissions.add('WRITE')
  }

  if (canDelete) {
    permissions.add('DELETE')
  }

  return PERMISSION_ORDER.filter((permission) => permissions.has(permission))
}

/**
 * Короткое описание прав для строки списка.
 * @param {string[]|undefined} permissions
 * @returns {string}
 */
export function describePermissions(permissions) {
  const { write, canDelete } = permissionsToFlags(permissions)

  if (write && canDelete) {
    return 'Полный доступ'
  }

  if (write) {
    return 'Редактирование'
  }

  if (canDelete) {
    return 'Удаление'
  }

  return 'Только чтение'
}
