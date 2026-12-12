export function formatDateTime(value) {
  if (!value) {
    return '—'
  }

  // LocalDateTime с @JsonFormat приходит как «2026-12-12 23:39:17»,
  // а без него — ISO «2026-12-12T23:39:17.813994». Понимаем оба варианта.
  const [date, time = ''] = String(value).trim().split(/[T ]/)
  const [year, month, day] = date.split('-')

  if (!year || !month || !day) {
    return String(value)
  }

  const shortTime = time.slice(0, 5)

  return `${day}.${month}.${year}${shortTime ? ` ${shortTime}` : ''}`
}

export function formatMinutes(value) {
  if (value === null || value === undefined || value === '') {
    return '—'
  }

  return `${value} мин`
}

export function formatAmount(value) {
  if (value === null || value === undefined) {
    return '—'
  }

  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(value)
}

export function plural(count, one, few, many) {
  const abs = Math.abs(count) % 100
  const last = abs % 10

  if (abs > 10 && abs < 20) {
    return many
  }

  if (last > 1 && last < 5) {
    return few
  }

  if (last === 1) {
    return one
  }

  return many
}
