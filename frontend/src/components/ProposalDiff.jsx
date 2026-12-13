function DiffValue({ value }) {
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <p className="text-sm text-slate-500 dark:text-slate-400">Пусто</p>
    }

    return (
      <ul className="list-disc space-y-1 pl-4 text-sm text-slate-700 dark:text-slate-200">
        {value.map((item, index) => (
          <li key={`${index}-${item}`} className="break-words">
            {item}
          </li>
        ))}
      </ul>
    )
  }

  return (
    <p className="whitespace-pre-line break-words text-sm text-slate-700 dark:text-slate-200">
      {value}
    </p>
  )
}

/**
 * Таблица изменений предложения: что сейчас и что предлагается.
 * @param {{diff: Array<{label: string, before: string|string[], after: string|string[]}>}} props
 */
export default function ProposalDiff({ diff }) {
  if (!diff?.length) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400">
        В предложении нет изменений, которые можно показать.
      </p>
    )
  }

  return (
    <ul className="space-y-4">
      {diff.map(({ label, before, after }) => (
        <li key={label}>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
            <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/60">
              <p className="mb-1 text-xs font-medium text-slate-500 dark:text-slate-400">Сейчас</p>
              <DiffValue value={before} />
            </div>
            <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <p className="mb-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                Предлагается
              </p>
              <DiffValue value={after} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
