/**
 * Права приходят с сервера в DTO (`canEdit`, `canDelete`, `canManageCollaborators`),
 * поэтому UI доверяет им, а локальную проверку использует только как запасной вариант.
 * @param {{canEdit?: boolean, authorId?: number}|null|undefined} entity книга или рецепт
 * @param {{id: number, role: string}|null|undefined} user текущий пользователь
 * @returns {boolean}
 */
export function canEdit(entity, user) {
  if (!entity) {
    return false
  }

  if (typeof entity.canEdit === 'boolean') {
    return entity.canEdit
  }

  if (!user) {
    return false
  }

  if (user.role === 'ADMIN') {
    return true
  }

  return entity.authorId != null && entity.authorId === user.id
}

/**
 * Можно ли удалить запись. Флаг с сервера в приоритете, иначе — как `canEdit`.
 * @param {{canDelete?: boolean, canEdit?: boolean, authorId?: number}|null|undefined} entity
 * @param {{id: number, role: string}|null|undefined} user
 * @returns {boolean}
 */
export function canDelete(entity, user) {
  if (!entity) {
    return false
  }

  if (typeof entity.canDelete === 'boolean') {
    return entity.canDelete
  }

  return canEdit(entity, user)
}

/**
 * Может ли пользователь форкнуть книгу: только публичную и не свою.
 * Гость тоже видит кнопку — при клике его отправит на вход.
 * @param {{visibility?: string, authorId?: number}|null|undefined} book
 * @param {{id: number}|null|undefined} user
 * @returns {boolean}
 */
export function canFork(book, user) {
  if (!book || book.visibility !== 'PUBLIC') {
    return false
  }

  return !user || book.authorId !== user.id
}

/**
 * Может ли пользователь управлять со-авторами книги.
 * @param {{canManageCollaborators?: boolean}|null|undefined} book
 * @returns {boolean}
 */
export function canManageCollaborators(book) {
  return Boolean(book?.canManageCollaborators)
}
