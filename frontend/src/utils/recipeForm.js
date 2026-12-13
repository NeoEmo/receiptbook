import { parseDecimal, parseInteger } from './number'
import { fontFromApi, fontToApi } from './appearance'

let nextKey = 0

function createKey() {
  nextKey += 1
  return `row-${nextKey}`
}

/**
 * Пустая форма рецепта.
 * @param {number|string|null} bookId книга, в которой создаётся рецепт
 * @returns {object} состояние формы
 */
export function emptyRecipeForm(bookId = '') {
  return {
    title: '',
    description: '',
    time: '',
    portions: '',
    calories: '',
    sources: '',
    categoryId: '',
    difficulty: '',
    cuisine: '',
    fontFamily: 'default',
    tags: [],
    steps: [{ key: createKey(), description: '' }],
    ingredients: [],
  }
}

/**
 * Заполняет форму данными рецепта из API.
 * @param {object} recipe рецепт
 * @returns {object} состояние формы
 */
export function recipeToForm(recipe) {
  return {
    title: recipe.title ?? '',
    description: recipe.description ?? '',
    time: recipe.time ?? '',
    portions: recipe.portions ?? '',
    calories: recipe.calories ?? '',
    sources: recipe.sources ?? '',
    categoryId: recipe.category?.id ? String(recipe.category.id) : '',
    difficulty: recipe.difficulty ?? '',
    cuisine: recipe.cuisine ?? '',
    fontFamily: fontFromApi(recipe.fontFamily),
    tags: recipe.tags ?? [],
    steps: (recipe.steps ?? []).map((step) => ({
      key: createKey(),
      description: step.description ?? '',
    })),
    ingredients: (recipe.ingredients ?? []).map((ingredient) => ({
      key: createKey(),
      ingredientId: ingredient.ingredientId ?? null,
      name: ingredient.ingredientName ?? '',
      // в русской локали дробное количество удобнее видеть с запятой
      amount:
        ingredient.amount === undefined || ingredient.amount === null
          ? ''
          : String(ingredient.amount).replace('.', ','),
      unit: ingredient.unit ?? 'GRAM',
    })),
  }
}

/**
 * Преобразует форму в тело запроса. Пустые строки становятся null, числа — числами.
 * @param {object} form состояние формы
 * @param {number|string|null} bookId книга для POST (в PATCH книга не передаётся)
 * @returns {object} тело запроса
 */
export function recipeFormToPayload(form, bookId = null) {
  const payload = {
    title: form.title.trim(),
    description: form.description.trim() || null,
    categoryId: form.categoryId ? Number(form.categoryId) : null,
    difficulty: form.difficulty || null,
    cuisine: form.cuisine || null,
    fontFamily: fontToApi(form.fontFamily),
    portions: parseInteger(form.portions),
    calories: parseInteger(form.calories),
    time: parseInteger(form.time),
    sources: form.sources.trim() || null,
    tagIds: form.tags.map((tag) => tag.id).sort((left, right) => left - right),
    steps: form.steps
      .map((step) => step.description.trim())
      .filter(Boolean)
      .map((description) => ({ description })),
    ingredients: form.ingredients
      .filter((ingredient) => ingredient.ingredientId)
      .map((ingredient) => ({
        ingredientId: ingredient.ingredientId,
        amount: parseDecimal(ingredient.amount),
        unit: ingredient.unit,
      })),
  }

  if (bookId) {
    payload.bookId = Number(bookId)
  }

  return payload
}

/**
 * Проверяет форму перед отправкой и возвращает ошибки по полям.
 * @param {object} form состояние формы
 * @returns {{fields: Record<string, string>, ingredients: Record<string, string>}}
 */
export function validateRecipeForm(form) {
  const errors = { fields: {}, ingredients: {}, steps: {} }

  if (!form.title.trim()) {
    errors.fields.title = 'Укажите название'
  }

  const time = parseInteger(form.time)

  if (time === null || Number.isNaN(time) || time < 1) {
    errors.fields.time = 'Целое число минут, не меньше 1'
  }

  const portions = parseInteger(form.portions)

  if (portions !== null && (Number.isNaN(portions) || portions < 1)) {
    errors.fields.portions = 'Целое число от 1 или оставьте поле пустым'
  }

  const calories = parseInteger(form.calories)

  if (calories !== null && (Number.isNaN(calories) || calories < 0)) {
    errors.fields.calories = 'Целое число от 0 или оставьте поле пустым'
  }

  for (const ingredient of form.ingredients) {
    const typedName = String(ingredient.name ?? '').trim()
    const typedAmount = String(ingredient.amount ?? '').trim()

    if (!ingredient.ingredientId) {
      if (typedName || typedAmount) {
        errors.ingredients[ingredient.key] =
          'Выберите ингредиент из списка, создайте новый или удалите строку'
      }
      continue
    }

    const amount = parseDecimal(ingredient.amount)

    if (amount === null || Number.isNaN(amount) || amount <= 0) {
      errors.ingredients[ingredient.key] = 'Укажите количество'
      continue
    }

    if (!ingredient.unit) {
      errors.ingredients[ingredient.key] = 'Выберите единицу измерения'
    }
  }

  return errors
}

/**
 * Есть ли в результате валидации хотя бы одна ошибка.
 * @param {{fields: object, ingredients: object}} errors
 * @returns {boolean}
 */
export function hasRecipeErrors(errors) {
  return Object.keys(errors.fields).length > 0 || Object.keys(errors.ingredients).length > 0
}

/**
 * Раскладывает серверные `fieldErrors` по полям формы.
 * Ключи приходят путями: `title`, `bookId`, `ingredients[0].amount`, `steps[0].description`.
 * @param {Record<string, string>} fieldErrors карта ошибок с сервера
 * @param {object} form текущее состояние формы (нужно для ключей строк)
 * @returns {{fields: object, ingredients: object, steps: object}}
 */
export function mapRecipeFieldErrors(fieldErrors, form) {
  const errors = { fields: {}, ingredients: {}, steps: {} }

  Object.entries(fieldErrors ?? {}).forEach(([path, message]) => {
    if (path === 'bookId') {
      errors.fields.book = message
      return
    }

    if (['title', 'time', 'portions', 'calories', 'description', 'sources', 'fontFamily'].includes(path)) {
      errors.fields[path] = message
      return
    }

    const ingredientMatch = path.match(/^ingredients\[(\d+)\]\.(\w+)$/)

    if (ingredientMatch) {
      const row = form.ingredients[Number(ingredientMatch[1])]

      if (row) {
        errors.ingredients[row.key] = message
      }
      return
    }

    const stepMatch = path.match(/^steps\[(\d+)\]\.description$/)

    if (stepMatch) {
      const row = form.steps[Number(stepMatch[1])]

      if (row) {
        errors.steps[row.key] = message
      }
    }
  })

  return errors
}

/**
 * Меняет местами строку списка с соседней.
 * @param {Array} items список строк формы
 * @param {number} index индекс строки
 * @param {number} direction -1 вверх, 1 вниз
 * @returns {Array} новый список
 */
export function moveItem(items, index, direction) {
  const target = index + direction

  if (target < 0 || target >= items.length) {
    return items
  }

  const next = [...items]
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item)

  return next
}

/**
 * Новая пустая строка ингредиента.
 * @returns {object} строка формы
 */
export function emptyIngredientRow() {
  return { key: createKey(), ingredientId: null, name: '', amount: '', unit: 'GRAM' }
}

/**
 * Новая пустая строка шага.
 * @returns {object} строка формы
 */
export function emptyStepRow() {
  return { key: createKey(), description: '' }
}
