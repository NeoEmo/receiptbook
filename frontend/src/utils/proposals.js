import { formatAmount } from './format'
import { cuisineLabels, difficultyLabels, labelOf, unitLabels } from './labels'

export const proposalStatusLabels = {
  PENDING: 'Ожидает решения',
  ACCEPTED: 'Принято',
  REJECTED: 'Отклонено',
  CONFLICTED: 'Конфликт версий',
  WITHDRAWN: 'Отозвано',
}

export const proposalStatusClassNames = {
  PENDING: 'badge bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  ACCEPTED: 'badge bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  REJECTED: 'badge bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300',
  CONFLICTED: 'badge bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300',
  WITHDRAWN: 'badge bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
}

/**
 * @param {string|undefined} status
 * @returns {string}
 */
export function proposalStatusLabel(status) {
  return proposalStatusLabels[status] ?? status ?? 'Неизвестно'
}

/**
 * @param {string|undefined} status
 * @returns {boolean}
 */
export function isPendingProposal(status) {
  return status === 'PENDING'
}

// Сервер сериализует неотправленные JsonNullable-поля как null,
// поэтому «не менялось» и «очистить» в payload неотличимы.
// Показываем только не-null значения; снятие значения в diff не попадает.
function has(payload, key) {
  const value = payload?.[key]

  return value !== null && value !== undefined
}

function textValue(value) {
  const text = String(value ?? '').trim()

  return text || '—'
}

function numberValue(value) {
  return value === null || value === undefined || value === '' ? '—' : String(value)
}

function minutesValue(value) {
  return value === null || value === undefined || value === '' ? '—' : `${value} мин`
}

function categoryValue(id, categoryName) {
  if (id === null || id === undefined) {
    return 'Без категории'
  }

  return categoryName ? categoryName(id) : `Категория #${id}`
}

function enumValue(labels, value) {
  return value ? labelOf(labels, value) : 'Не указано'
}

function tagValues(ids, tagName) {
  return [...(ids ?? [])]
    .sort((left, right) => left - right)
    .map((id) => (tagName ? tagName(id) : `Тег #${id}`))
}

function ingredientValues(items, ingredientName) {
  return (items ?? []).map((item) => {
    const name = ingredientName
      ? ingredientName(item.ingredientId)
      : `Ингредиент #${item.ingredientId}`
    const amount = item.amount === null || item.amount === undefined ? '—' : formatAmount(item.amount)
    const unit = unitLabels[item.unit] ?? item.unit ?? ''

    return `${name} — ${amount} ${unit}`.trim()
  })
}

function stepValues(steps) {
  return (steps ?? []).map((step, index) => `${index + 1}. ${textValue(step.description)}`)
}

/**
 * Строит список изменений «сейчас → предлагается» по payload предложения.
 *
 * Payload — это `RecipePatchDTO`, в нём только изменённые поля.
 * Названия категорий, тегов и ингредиентов подставляет вызывающий код.
 *
 * @param {object|null|undefined} payload предложенные поля
 * @param {object|null|undefined} recipe текущая версия рецепта
 * @param {object} [resolvers] функции `categoryName`, `tagName`, `ingredientName`
 * @returns {Array<{label: string, before: string|string[], after: string|string[]}>}
 */
export function buildProposalDiff(payload, recipe, resolvers = {}) {
  if (!payload || !recipe) {
    return []
  }

  const { categoryName, tagName, ingredientName } = resolvers
  const diff = []
  const add = (label, before, after) => diff.push({ label, before, after })

  if (has(payload, 'title')) {
    add('Название', textValue(recipe.title), textValue(payload.title))
  }

  if (has(payload, 'description')) {
    add('Описание', textValue(recipe.description), textValue(payload.description))
  }

  if (has(payload, 'categoryId')) {
    add(
      'Категория',
      categoryValue(recipe.category?.id ?? null, categoryName),
      categoryValue(payload.categoryId ?? null, categoryName),
    )
  }

  if (has(payload, 'difficulty')) {
    add(
      'Сложность',
      enumValue(difficultyLabels, recipe.difficulty),
      enumValue(difficultyLabels, payload.difficulty),
    )
  }

  if (has(payload, 'cuisine')) {
    add(
      'Кухня',
      enumValue(cuisineLabels, recipe.cuisine),
      enumValue(cuisineLabels, payload.cuisine),
    )
  }

  if (has(payload, 'time')) {
    add('Время', minutesValue(recipe.time), minutesValue(payload.time))
  }

  if (has(payload, 'portions')) {
    add('Порции', numberValue(recipe.portions), numberValue(payload.portions))
  }

  if (has(payload, 'calories')) {
    add('Калории', numberValue(recipe.calories), numberValue(payload.calories))
  }

  if (has(payload, 'sources')) {
    add('Источники', textValue(recipe.sources), textValue(payload.sources))
  }

  if (has(payload, 'tagIds')) {
    add(
      'Теги',
      tagValues((recipe.tags ?? []).map((tag) => tag.id), tagName),
      tagValues(payload.tagIds, tagName),
    )
  }

  if (has(payload, 'steps')) {
    add('Шаги', stepValues(recipe.steps), stepValues(payload.steps))
  }

  if (has(payload, 'ingredients')) {
    add(
      'Ингредиенты',
      ingredientValues(recipe.ingredients, ingredientName),
      ingredientValues(payload.ingredients, ingredientName),
    )
  }

  return diff
}
