import { useEffect, useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import { dictionariesApi } from '../api/dictionariesApi'

/**
 * Догружает названия ингредиентов по id через `GET /api/ingredients/{id}`.
 * Нужно для diff предложений: в payload приходят только id, а новых
 * ингредиентов в текущем рецепте ещё нет.
 *
 * @param {Array<number|string>} ids
 * @returns {Record<string, string>} id → название
 */
export function useIngredientLookup(ids = []) {
  const dispatch = useDispatch()
  const [names, setNames] = useState({})
  const requested = useRef(new Set())

  const key = ids
    .filter((id) => id !== null && id !== undefined)
    .map(String)
    .sort()
    .join(',')

  useEffect(() => {
    if (!key) {
      return
    }

    for (const id of key.split(',')) {
      if (requested.current.has(id)) {
        continue
      }

      requested.current.add(id)

      dispatch(
        dictionariesApi.endpoints.getIngredient.initiate(id, { subscribe: false }),
      )
        .unwrap()
        .then((ingredient) => {
          setNames((previous) =>
            previous[id] === ingredient.name ? previous : { ...previous, [id]: ingredient.name },
          )
        })
        .catch(() => {
          setNames((previous) =>
            previous[id] ? previous : { ...previous, [id]: `Ингредиент #${id}` },
          )
        })
    }
  }, [dispatch, key])

  return names
}
