import { describe, expect, it } from 'vitest'
import { exportFileName, parseExportFile, translateImportWarnings } from './exportImport'

describe('exportFileName', () => {
  it('собирает имя с датой', () => {
    expect(exportFileName(new Date(2026, 11, 13))).toBe('receiptbook-export-2026-12-13.json')
    expect(exportFileName(new Date(2027, 0, 5))).toBe('receiptbook-export-2027-01-05.json')
  })
})

describe('parseExportFile', () => {
  it('считает книги, рецепты и избранное', () => {
    const result = parseExportFile(
      JSON.stringify({
        formatVersion: 1,
        books: [
          { title: 'A', recipes: [{ title: 'r1' }, { title: 'r2' }] },
          { title: 'B', recipes: [] },
        ],
        favorites: [{ type: 'BOOK', title: 'A' }],
      }),
    )

    expect(result.summary).toEqual({ books: 2, recipes: 2, favorites: 1 })
    expect(result.data.formatVersion).toBe(1)
  })

  it('отклоняет не JSON', () => {
    expect(parseExportFile('{oops').error).toBe('Файл не является корректным JSON')
  })

  it('проверяет версию и список книг', () => {
    expect(parseExportFile(JSON.stringify({ formatVersion: 2, books: [] })).error).toBe(
      'Неизвестная версия файла экспорта',
    )
    expect(parseExportFile(JSON.stringify({ formatVersion: 1 })).error).toBe(
      'В файле нет списка книг',
    )
    expect(parseExportFile('[]').error).toBe('В файле нет данных ReceiptBook')
  })
})

describe('translateImportWarnings', () => {
  it('переводит известные предупреждения', () => {
    expect(
      translateImportWarnings([
        'Book already exists: Домашние рецепты',
        'Category not found, recipe imported without category: Выпечка',
        'Empty recipe entry was skipped',
        'Unknown font family, applied DEFAULT: COMIC',
      ]),
    ).toEqual([
      'Книга уже существует: Домашние рецепты',
      'Категория не найдена, рецепт импортирован без категории: Выпечка',
      'Пропущена пустая запись рецепта',
      'Неизвестный шрифт, применён стандартный: COMIC',
    ])
  })

  it('неизвестные оставляет как есть', () => {
    expect(translateImportWarnings(['Something new'])).toEqual(['Something new'])
    expect(translateImportWarnings(undefined)).toEqual([])
  })
})
