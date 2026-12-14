/**
 * Имя файла экспорта на клиенте: сервер отдаёт только JSON, а дата нужна в имени.
 * @param {Date} [date]
 * @returns {string}
 */
export function exportFileName(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0')

  return `receiptbook-export-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`
}

/**
 * Разбирает выбранный файл экспорта и считает, что внутри.
 * @param {string} text содержимое файла
 * @returns {{error: string}|{data: object, summary: {books: number, recipes: number, favorites: number}}}
 */
export function parseExportFile(text) {
  let data

  try {
    data = JSON.parse(text)
  } catch {
    return { error: 'Файл не является корректным JSON' }
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { error: 'В файле нет данных ReceiptBook' }
  }

  if (data.formatVersion !== 1) {
    return { error: 'Неизвестная версия файла экспорта' }
  }

  if (!Array.isArray(data.books)) {
    return { error: 'В файле нет списка книг' }
  }

  const recipes = data.books.reduce(
    (total, book) => total + (Array.isArray(book?.recipes) ? book.recipes.length : 0),
    0,
  )

  return {
    data,
    summary: {
      books: data.books.length,
      recipes,
      favorites: Array.isArray(data.favorites) ? data.favorites.length : 0,
    },
  }
}

const WARNING_RULES = [
  [/^Book already exists: (.+)$/i, 'Книга уже существует: $1'],
  [/^Recipe already exists: (.+)$/i, 'Рецепт уже существует: $1'],
  [
    /^Category not found, recipe imported without category: (.+)$/i,
    'Категория не найдена, рецепт импортирован без категории: $1',
  ],
  [/^Favorite book not found: (.+)$/i, 'Избранная книга не найдена: $1'],
  [/^Favorite recipe not found: (.+)$/i, 'Избранный рецепт не найден: $1'],
  [/^Unknown favorite type: (.+)$/i, 'Неизвестный тип избранного: $1'],
  [/^Empty book entry was skipped$/i, 'Пропущена пустая запись книги'],
  [/^Empty recipe entry was skipped$/i, 'Пропущена пустая запись рецепта'],
  [/^Book without title was skipped$/i, 'Пропущена книга без названия'],
  [/^Recipe without title was skipped$/i, 'Пропущен рецепт без названия'],
  [/^Favorite without type or title was skipped$/i, 'Пропущено избранное без типа или названия'],
  [
    /^Unknown font family, applied DEFAULT: (.+)$/i,
    'Неизвестный шрифт, применён стандартный: $1',
  ],
]

/**
 * Переводит предупреждения импорта, которые сервер собирает по-английски.
 * @param {string[]|undefined} warnings
 * @returns {string[]}
 */
export function translateImportWarnings(warnings) {
  return (warnings ?? []).map((warning) => {
    for (const [pattern, replacement] of WARNING_RULES) {
      if (pattern.test(warning)) {
        return warning.replace(pattern, replacement)
      }
    }

    return warning
  })
}
