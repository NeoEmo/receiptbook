// разделители дроби, которые люди реально набирают: «/», «\» и юникодный «⁄»
const FRACTION_SEPARATOR = String.raw`[/\\⁄]`

const MIXED_FRACTION_PATTERN = new RegExp(
  String.raw`^(\d+)\s+(\d+(?:[.,]\d+)?)` + FRACTION_SEPARATOR + String.raw`(\d+(?:[.,]\d+)?)$`,
)

const FRACTION_PATTERN = new RegExp(
  String.raw`^(\d+(?:\.\d+)?)` + FRACTION_SEPARATOR + String.raw`(\d+(?:\.\d+)?)$`,
)

function toNumber(value) {
  return Number(String(value).replace(',', '.'))
}

/**
 * Разбирает число, введённое человеком: понимает запятую как десятичный разделитель,
 * дроби вида «1/2», «1\2» или «1⁄2» и смешанные числа «1 1/2», игнорирует пробелы.
 * @param {string|number|null|undefined} value введённое значение
 * @returns {number|null} число, null для пустой строки или NaN для мусора
 */
export function parseDecimal(value) {
  if (value === null || value === undefined) {
    return null
  }

  const raw = String(value).trim()

  // смешанное число проверяем до удаления пробелов: «1 1/2» = 1.5
  const mixed = raw.match(MIXED_FRACTION_PATTERN)

  if (mixed) {
    const denominator = toNumber(mixed[3])

    if (denominator === 0) {
      return Number.NaN
    }

    return toNumber(mixed[1]) + toNumber(mixed[2]) / denominator
  }

  const normalized = raw.replace(/\s+/g, '').replace(',', '.')

  if (!normalized) {
    return null
  }

  // «1/2», «1\2» или «3⁄4» — как часто пишут в кулинарных рецептах
  const fraction = normalized.match(FRACTION_PATTERN)

  if (fraction) {
    const denominator = Number(fraction[2])

    if (denominator === 0) {
      return Number.NaN
    }

    return Number(fraction[1]) / denominator
  }

  const parsed = Number(normalized)

  return Number.isFinite(parsed) ? parsed : Number.NaN
}

/**
 * Целое число из ввода или null, если поле пустое.
 * @param {string|number|null|undefined} value введённое значение
 * @returns {number|null} целое число или NaN
 */
export function parseInteger(value) {
  const parsed = parseDecimal(value)

  if (parsed === null) {
    return null
  }

  return Number.isInteger(parsed) ? parsed : Number.NaN
}
