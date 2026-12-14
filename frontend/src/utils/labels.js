export const difficultyLabels = {
  EASY: 'Легко',
  MEDIUM: 'Средне',
  HARD: 'Сложно',
  UNKNOWN: 'Не указано',
}

export const cuisineLabels = {
  ITALIAN: 'Итальянская',
  RUSSIAN: 'Русская',
  ASIAN: 'Азиатская',
  EUROPEAN: 'Европейская',
  AMERICAN: 'Американская',
  UNKNOWN: 'Не указана',
}

export const unitLabels = {
  GRAM: 'г',
  MILLILITER: 'мл',
  PIECE: 'шт',
  TEASPOON: 'ч. л.',
  TABLESPOON: 'ст. л.',
}

export const visibilityLabels = {
  PRIVATE: 'Приватная',
  PUBLIC: 'Публичная',
}

export const roleLabels = {
  USER: 'Пользователь',
  ADMIN: 'Администратор',
}

export const notificationTypeLabels = {
  PROPOSAL_CREATED: 'Новое предложение',
  PROPOSAL_ACCEPTED: 'Предложение принято',
  PROPOSAL_REJECTED: 'Предложение отклонено',
  COLLABORATOR_ADDED: 'Со-авторство',
  DRAFT_EXPIRING: 'Черновик истекает',
}

export function labelOf(labels, value, fallback = 'Не указано') {
  if (!value) {
    return fallback
  }

  return labels[value] ?? value
}
