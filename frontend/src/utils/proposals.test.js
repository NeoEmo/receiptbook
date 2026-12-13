import { describe, expect, it } from 'vitest'
import { buildProposalDiff, isPendingProposal, proposalStatusLabel } from './proposals'

const recipe = {
  title: 'Каша',
  description: 'Простая',
  time: 10,
  portions: 2,
  calories: 200,
  sources: null,
  difficulty: 'EASY',
  cuisine: 'RUSSIAN',
  category: { id: 1, name: 'Завтрак' },
  tags: [
    { id: 2, title: 'Быстро' },
    { id: 1, title: 'Завтрак' },
  ],
  steps: [{ description: 'Сварить' }],
  ingredients: [
    { ingredientId: 5, ingredientName: 'Овсянка', amount: 100, unit: 'GRAM' },
  ],
}

const resolvers = {
  categoryName: (id) => (id === 2 ? 'Выпечка' : 'Завтрак'),
  tagName: (id) => ({ 1: 'Завтрак', 2: 'Быстро', 3: 'Новое' })[id] ?? `Тег #${id}`,
  ingredientName: (id) => ({ 5: 'Овсянка', 6: 'Молоко' })[id] ?? `Ингредиент #${id}`,
}

describe('buildProposalDiff', () => {
  it('показывает только изменённые поля', () => {
    const diff = buildProposalDiff({ title: 'Новая каша', time: 15 }, recipe, resolvers)

    expect(diff.map((item) => item.label)).toEqual(['Название', 'Время'])
    expect(diff[0]).toEqual({ label: 'Название', before: 'Каша', after: 'Новая каша' })
    expect(diff[1]).toEqual({ label: 'Время', before: '10 мин', after: '15 мин' })
  })

  it('подставляет названия тегов, категорий и ингредиентов', () => {
    const diff = buildProposalDiff(
      { categoryId: 2, tagIds: [3, 1], ingredients: [{ ingredientId: 6, amount: 200, unit: 'MILLILITER' }] },
      recipe,
      resolvers,
    )

    expect(diff.find((item) => item.label === 'Категория')).toEqual({
      label: 'Категория',
      before: 'Завтрак',
      after: 'Выпечка',
    })
    expect(diff.find((item) => item.label === 'Теги').before).toEqual(['Завтрак', 'Быстро'])
    expect(diff.find((item) => item.label === 'Теги').after).toEqual(['Завтрак', 'Новое'])
    expect(diff.find((item) => item.label === 'Ингредиенты').after).toEqual([
      'Молоко — 200 мл',
    ])
  })

  it('показывает шаги по порядку', () => {
    const diff = buildProposalDiff(
      { steps: [{ description: 'Вскипятить' }, { description: 'Сварить' }] },
      recipe,
    )

    expect(diff[0].before).toEqual(['1. Сварить'])
    expect(diff[0].after).toEqual(['1. Вскипятить', '2. Сварить'])
  })

  it('без данных возвращает пустой список', () => {
    expect(buildProposalDiff(null, recipe)).toEqual([])
    expect(buildProposalDiff({}, null)).toEqual([])
  })

  it('показывает явную очистку поля', () => {
    const diff = buildProposalDiff({ description: null, tagIds: null, steps: null }, recipe)

    expect(diff.find((item) => item.label === 'Описание')).toEqual({
      label: 'Описание',
      before: 'Простая',
      after: '—',
    })
    expect(diff.find((item) => item.label === 'Теги').after).toEqual([])
    expect(diff.find((item) => item.label === 'Шаги').after).toEqual([])
  })
})
describe('статусы предложений', () => {
  it('переводит статусы', () => {
    expect(proposalStatusLabel('PENDING')).toBe('Ожидает решения')
    expect(proposalStatusLabel('ACCEPTED')).toBe('Принято')
    expect(proposalStatusLabel(undefined)).toBe('Неизвестно')
  })

  it('ожидающим считается только PENDING', () => {
    expect(isPendingProposal('PENDING')).toBe(true)
    expect(isPendingProposal('ACCEPTED')).toBe(false)
  })
})
