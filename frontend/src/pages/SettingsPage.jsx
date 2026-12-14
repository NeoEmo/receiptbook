import { useDispatch, useSelector } from 'react-redux'
import FontPicker from '../components/FontPicker'
import StylePicker from '../components/StylePicker'
import { persistStyle, selectStyle, setStyle } from '../features/theme/themeSlice'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useFontSettings } from '../hooks/useFontSettings'
import {
  contentTypographyStyle,
  lineHeightOptions,
  readingSizeOptions,
} from '../utils/appearance'
import { runAppearanceTransition } from '../utils/appearanceTransition'

function Segmented({ label, options, value, onChange }) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = value === option.value

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
                active
                  ? 'border-sky-700 bg-sky-50 text-sky-900 dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-200'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
              onClick={() => onChange(option.value)}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function SettingsPage() {
  const dispatch = useDispatch()
  const style = useSelector(selectStyle)
  const {
    settings: fontSettings,
    setGlobalFont,
    setReadingSize,
    setLineHeight,
  } = useFontSettings()

  useDocumentTitle('Настройки')

  const handleStyleChange = (value) => {
    runAppearanceTransition(() => {
      dispatch(setStyle(value))
      persistStyle(value)
    })
  }

  // «Как у книги» не имеет собственного стека — показываем предпросмотр
  // нейтральным системным шрифтом, как это увидит читатель без переопределения.
  const previewFont = fontSettings.global === 'server' ? 'default' : fontSettings.global

  return (
    <div className="mx-auto w-full max-w-2xl">
      <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Настройки</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Внешний вид хранится в этом браузере и не влияет на других пользователей.
      </p>

      <section className="card mt-4">
        <div className="card-body space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Стиль</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Выберите палитру интерфейса. У каждого стиля есть светлая и тёмная версия —
              они переключаются кнопкой в шапке.
            </p>
          </div>

          <StylePicker value={style} onChange={handleStyleChange} />
        </div>
      </section>

      <section className="card mt-4">
        <div className="card-body space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Чтение</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              По умолчанию берётся шрифт, выбранный автором книги или рецепта. Здесь можно
              переопределить его для себя, а кнопка «Aa» на странице меняет шрифт одной записи.
            </p>
          </div>

          <FontPicker
            value={fontSettings.global}
            onChange={setGlobalFont}
            includeServer
            catalog
          />

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/40">
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Как это выглядит
            </p>
            <p
              className="text-base text-slate-800 dark:text-slate-100"
              style={contentTypographyStyle(
                previewFont,
                fontSettings.size,
                fontSettings.lineHeight,
              )}
            >
              Съешь ещё этих мягких французских булок, да выпей чаю. Так будет выглядеть текст
              книги или рецепта с выбранными настройками.
            </p>
          </div>

          <Segmented
            label="Размер текста"
            options={readingSizeOptions}
            value={fontSettings.size}
            onChange={setReadingSize}
          />

          <Segmented
            label="Интерлиньяж"
            options={lineHeightOptions}
            value={fontSettings.lineHeight}
            onChange={setLineHeight}
          />
        </div>
      </section>
    </div>
  )
}
