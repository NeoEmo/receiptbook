import { useEffect, useState } from 'react'
import { useGetBookIconQuery, useGetRecipeIconQuery } from '../api/iconsApi'
import { isPublicIconUrl } from '../utils/icons'

const SHAPE = 'shrink-0 rounded-md border border-slate-200 object-cover dark:border-slate-700'

/**
 * Иконка книги или рецепта.
 *
 * Новые иконки лежат по публичному `/api/files/{uuid}` и рендерятся напрямую.
 * Для старых `/api/books|recipes/{id}/icon` файл качается через RTK Query
 * с Authorization: `<img>` не умеет присылать заголовок.
 *
 * @param {object} props
 * @param {'book'|'recipe'} props.kind
 * @param {number|string} props.id
 * @param {string|null|undefined} props.iconUrl `iconUrl` из DTO
 * @param {string} [props.alt] альтернативный текст (по умолчанию декоративная)
 * @param {string} [props.className] размеры
 */
export default function IconImage({ kind, id, iconUrl, alt = '', className = 'h-10 w-10' }) {
  const isBook = kind === 'book'
  const hasIcon = Boolean(iconUrl)
  const isPublic = isPublicIconUrl(iconUrl)
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    setBroken(false)
  }, [iconUrl])

  const legacyBook = useGetBookIconQuery(id, {
    skip: !hasIcon || isPublic || !isBook,
  })
  const legacyRecipe = useGetRecipeIconQuery(id, {
    skip: !hasIcon || isPublic || isBook,
  })

  const src = isPublic ? iconUrl : isBook ? legacyBook.data : legacyRecipe.data
  const failed = isBook ? legacyBook.isError : legacyRecipe.isError

  if (!hasIcon || broken) {
    return null
  }

  const shape = `${className} ${SHAPE}`

  if (!src) {
    return failed ? null : (
      <span
        aria-hidden="true"
        className={`${shape} block animate-pulse bg-slate-100 dark:bg-slate-800`}
      />
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={shape}
      onError={() => setBroken(true)}
    />
  )
}
