import { useGetBookIconQuery, useGetRecipeIconQuery } from '../api/iconsApi'

/**
 * Иконка книги или рецепта.
 *
 * Файл приходит отдельным запросом с Authorization (см. `iconsApi`),
 * поэтому `?v=updatedAt` не нужен: кэш RTK Query сбрасывается по тегу.
 *
 * @param {object} props
 * @param {'book'|'recipe'} props.kind
 * @param {number|string} props.id
 * @param {boolean} props.hasIcon есть ли иконка (по `iconUrl` из DTO)
 * @param {string} [props.alt] альтернативный текст (по умолчанию декоративная)
 * @param {string} [props.className] размеры и скругление
 */
export default function IconImage({ kind, id, hasIcon, alt = '', className = 'h-10 w-10' }) {
  const isBook = kind === 'book'
  const bookIcon = useGetBookIconQuery(id, { skip: !isBook || !hasIcon })
  const recipeIcon = useGetRecipeIconQuery(id, { skip: isBook || !hasIcon })

  const src = isBook ? bookIcon.data : recipeIcon.data
  const failed = isBook ? bookIcon.isError : recipeIcon.isError

  if (!hasIcon) {
    return null
  }

  const shape = `${className} shrink-0 rounded-md border border-slate-200 object-cover dark:border-slate-700`

  if (!src) {
    return failed ? null : (
      <span
        aria-hidden="true"
        className={`${shape} block animate-pulse bg-slate-100 dark:bg-slate-800`}
      />
    )
  }

  return <img src={src} alt={alt} className={shape} />
}
