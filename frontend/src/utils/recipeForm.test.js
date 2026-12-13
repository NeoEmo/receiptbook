import { describe, expect, it } from 'vitest'
import {
  emptyIngredientRow,
  emptyRecipeForm,
  hasRecipeErrors,
  mapRecipeFieldErrors,
  moveItem,
  recipeFormToPayload,
  recipeToForm,
  validateRecipeForm,
} from './recipeForm'

const recipe = {
  id: 10,
  title: 'Паста',
  description: 'Ужин',
  time: 20,
  portions: 2,
  calories: 480,
  sources: null,
  category: { id: 3, name: 'Основные блюда' },
  difficulty: 'EASY',
  cuisine: 'ITALIAN',
  tags: [
    { id: 5, title: 'Быстро' },
    { id: 2, title: 'Завтрак' },
  ],
  steps: [{ id: 1, stepNumber: 1, description: 'Сварить пасту' }],
  ingredients: [
    { id: 1, ingredientId: 7, ingredientName: 'Паста', amount: 200, unit: 'GRAM' },
  ],
}

describe('recipeToForm и recipeFormToPayload', () => {
  it('не теряет данные при повторном сохранении без изменений', () => {
    const form = recipeToForm(recipe)
    const payload = recipeFormToPayload(form)

    expect(payload).toEqual({
      title: 'Паста',
      description: 'Ужин',
      categoryId: 3,
      difficulty: 'EASY',
      cuisine: 'ITALIAN',
      fontFamily: 'DEFAULT',
      portions: 2,
      calories: 480,
      time: 20,
      sources: null,
      tagIds: [2, 5],
      steps: [{ description: 'Сварить пасту' }],
      ingredients: [{ ingredientId: 7, amount: 200, unit: 'GRAM' }],
    })
  })

  it('добавляет bookId только при создании', () => {
    const payload = recipeFormToPayload(recipeToForm(recipe), 4)

    expect(payload.bookId).toBe(4)
  })

  it('превращает пустые строки в null и отбрасывает пустые шаги', () => {
    const form = emptyRecipeForm()
    form.title = '  Суп  '
    form.time = '30'
    form.steps = [
      { key: 'a', description: '  ' },
      { key: 'b', description: ' Варить ' },
    ]

    const payload = recipeFormToPayload(form)

    expect(payload.title).toBe('Суп')
    expect(payload.description).toBeNull()
    expect(payload.categoryId).toBeNull()
    expect(payload.tagIds).toEqual([])
    expect(payload.steps).toEqual([{ description: 'Варить' }])
    expect(payload.ingredients).toEqual([])
  })

  it('отбрасывает строки ингредиентов без выбранного ингредиента', () => {
    const form = emptyRecipeForm()
    form.ingredients = [emptyIngredientRow()]

    expect(recipeFormToPayload(form).ingredients).toEqual([])
  })
})

describe('validateRecipeForm', () => {
  function validForm() {
    const form = emptyRecipeForm()
    form.title = 'Суп'
    form.time = '15'
    return form
  }

  it('пропускает корректную форму', () => {
    expect(hasRecipeErrors(validateRecipeForm(validForm()))).toBe(false)
  })

  it('требует название', () => {
    const form = validForm()
    form.title = '   '

    expect(validateRecipeForm(form).fields.title).toBeTruthy()
  })

  it('требует целое время не меньше минуты', () => {
    const form = validForm()

    form.time = '0'
    expect(validateRecipeForm(form).fields.time).toBeTruthy()

    form.time = '1.5'
    expect(validateRecipeForm(form).fields.time).toBeTruthy()

    form.time = ''
    expect(validateRecipeForm(form).fields.time).toBeTruthy()
  })

  it('проверяет порции и калории', () => {
    const form = validForm()
    form.portions = '0'
    expect(validateRecipeForm(form).fields.portions).toBeTruthy()

    form.portions = ''
    form.calories = '-5'
    expect(validateRecipeForm(form).fields.calories).toBeTruthy()
  })

  it('требует количество для выбранного ингредиента', () => {
    const form = validForm()
    form.ingredients = [{ key: 'a', ingredientId: 7, name: 'Мука', amount: '', unit: 'GRAM' }]

    expect(validateRecipeForm(form).ingredients.a).toContain('количество')
  })

  it('ругается на текст без выбранного ингредиента', () => {
    const form = validForm()
    form.ingredients = [{ key: 'a', ingredientId: null, name: 'Ванилин', amount: '', unit: 'GRAM' }]

    expect(validateRecipeForm(form).ingredients.a).toContain('Выберите ингредиент')
  })

  it('ругается на количество без выбранного ингредиента', () => {
    const form = validForm()
    form.ingredients = [{ key: 'a', ingredientId: null, name: '', amount: '10', unit: 'GRAM' }]

    expect(validateRecipeForm(form).ingredients.a).toContain('Выберите ингредиент')
  })

  it('пропускает полностью пустую строку ингредиента', () => {
    const form = validForm()
    form.ingredients = [{ key: 'a', ingredientId: null, name: '', amount: '', unit: 'GRAM' }]

    expect(validateRecipeForm(form).ingredients.a).toBeUndefined()
  })

  it('принимает дробное количество с запятой', () => {
    const form = validForm()
    form.ingredients = [{ key: 'a', ingredientId: 7, name: 'Сахар', amount: '0,5', unit: 'TEASPOON' }]

    expect(hasRecipeErrors(validateRecipeForm(form))).toBe(false)
    expect(recipeFormToPayload(form).ingredients).toEqual([
      { ingredientId: 7, amount: 0.5, unit: 'TEASPOON' },
    ])
  })

  it('принимает простое дробное количество «1/2»', () => {
    const form = validForm()
    form.ingredients = [{ key: 'a', ingredientId: 7, name: 'Соль', amount: '1/2', unit: 'TEASPOON' }]

    expect(hasRecipeErrors(validateRecipeForm(form))).toBe(false)
    expect(recipeFormToPayload(form).ingredients).toEqual([
      { ingredientId: 7, amount: 0.5, unit: 'TEASPOON' },
    ])
  })

  it('считает время с запятой ошибочным, потому что оно должно быть целым', () => {
    const form = validForm()
    form.time = '1,5'

    expect(validateRecipeForm(form).fields.time).toBeTruthy()
  })

  it('требует единицу измерения', () => {
    const form = validForm()
    form.ingredients = [{ key: 'a', ingredientId: 7, name: 'Мука', amount: '10', unit: '' }]

    expect(validateRecipeForm(form).ingredients.a).toContain('единицу')
  })

  it('hasRecipeErrors учитывает и поля, и ингредиенты', () => {
    expect(hasRecipeErrors({ fields: {}, ingredients: {} })).toBe(false)
    expect(hasRecipeErrors({ fields: { title: 'x' }, ingredients: {} })).toBe(true)
    expect(hasRecipeErrors({ fields: {}, ingredients: { a: 'x' } })).toBe(true)
  })
})

describe('mapRecipeFieldErrors', () => {
  const form = {
    ingredients: [
      { key: 'i1', ingredientId: 1, name: 'Мука', amount: '1', unit: 'GRAM' },
      { key: 'i2', ingredientId: 2, name: 'Соль', amount: '1', unit: 'GRAM' },
    ],
    steps: [{ key: 's1', description: 'Смешать' }],
  }

  it('раскладывает простые поля и bookId', () => {
    const errors = mapRecipeFieldErrors(
      { title: 'Укажите название', portions: 'Порции', bookId: 'Нужна книга' },
      form,
    )

    expect(errors.fields).toEqual({
      title: 'Укажите название',
      portions: 'Порции',
      book: 'Нужна книга',
    })
  })

  it('привязывает ошибки ингредиентов к ключам строк', () => {
    const errors = mapRecipeFieldErrors(
      {
        'ingredients[1].amount': 'Ingredient amount must be positive',
        'ingredients[0].unit': 'Единица обязательна',
      },
      form,
    )

    expect(errors.ingredients).toEqual({
      i2: 'Ingredient amount must be positive',
      i1: 'Единица обязательна',
    })
  })

  it('привязывает ошибки шагов и игнорирует неизвестные пути', () => {
    const errors = mapRecipeFieldErrors(
      { 'steps[0].description': 'Шаг обязателен', somethingElse: 'x', 'ingredients[9].amount': 'y' },
      form,
    )

    expect(errors.steps).toEqual({ s1: 'Шаг обязателен' })
    expect(errors.ingredients).toEqual({})
    expect(errors.fields).toEqual({})
  })
})

describe('moveItem', () => {
  const items = [{ key: 'a' }, { key: 'b' }, { key: 'c' }]

  it('поднимает строку', () => {
    expect(moveItem(items, 1, -1).map((item) => item.key)).toEqual(['b', 'a', 'c'])
  })

  it('опускает строку', () => {
    expect(moveItem(items, 1, 1).map((item) => item.key)).toEqual(['a', 'c', 'b'])
  })

  it('не выходит за границы списка', () => {
    expect(moveItem(items, 0, -1)).toBe(items)
    expect(moveItem(items, 2, 1)).toBe(items)
  })

  it('не меняет исходный массив', () => {
    moveItem(items, 0, 1)

    expect(items.map((item) => item.key)).toEqual(['a', 'b', 'c'])
  })
})
