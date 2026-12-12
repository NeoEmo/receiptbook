import { Link } from 'react-router-dom'
import { recipeMeta } from '../utils/recipe'
import FavoriteButton, { HeartIcon } from './FavoriteButton'
import IconImage from './IconImage'

export default function RecipeList({ recipes = [], favoriteActions = false }) {
  return (
    <ul className="list">
      {recipes.map((recipe) => (
        <li key={recipe.id} className="list-row flex items-start justify-between gap-3">
          <Link to={`/recipes/${recipe.id}`} className="flex min-w-0 flex-1 items-start gap-3">
            <IconImage kind="recipe" id={recipe.id} hasIcon={Boolean(recipe.iconUrl)} className="h-10 w-10" />
            <span className="min-w-0">
              <span className="font-medium text-sky-700 dark:text-sky-400">{recipe.title}</span>
              {recipe.description ? (
                <span className="mt-1 line-clamp-2 block text-sm text-slate-600 dark:text-slate-400">
                  {recipe.description}
                </span>
              ) : null}
              <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                {recipeMeta(recipe)}
              </span>
            </span>
          </Link>

          {favoriteActions ? (
            <FavoriteButton compact kind="recipe" id={recipe.id} favorite={Boolean(recipe.favorite)} />
          ) : recipe.favorite ? (
            <span className="mt-0.5 shrink-0 text-rose-500" title="В избранном" aria-label="В избранном">
              <HeartIcon filled />
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
