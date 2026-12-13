import { describe, expect, it } from 'vitest'
import { describePermissions, flagsToPermissions, permissionsToFlags } from './collaborators'

describe('permissionsToFlags', () => {
  it('читает WRITE и DELETE', () => {
    expect(permissionsToFlags(['READ', 'WRITE'])).toEqual({ write: true, canDelete: false })
    expect(permissionsToFlags(['READ', 'WRITE', 'DELETE'])).toEqual({
      write: true,
      canDelete: true,
    })
  })

  it('не падает на пустом значении', () => {
    expect(permissionsToFlags(undefined)).toEqual({ write: false, canDelete: false })
  })
})

describe('flagsToPermissions', () => {
  it('всегда добавляет READ', () => {
    expect(flagsToPermissions({})).toEqual(['READ'])
    expect(flagsToPermissions({ write: true })).toEqual(['READ', 'WRITE'])
  })

  it('добавляет DELETE и сохраняет порядок', () => {
    expect(flagsToPermissions({ canDelete: true })).toEqual(['READ', 'DELETE'])
    expect(flagsToPermissions({ write: true, canDelete: true })).toEqual([
      'READ',
      'WRITE',
      'DELETE',
    ])
  })
})

describe('describePermissions', () => {
  it('описывает набор по-русски', () => {
    expect(describePermissions(['READ'])).toBe('Только чтение')
    expect(describePermissions(['READ', 'WRITE'])).toBe('Редактирование')
    expect(describePermissions(['READ', 'DELETE'])).toBe('Удаление')
    expect(describePermissions(['READ', 'WRITE', 'DELETE'])).toBe('Полный доступ')
  })
})
