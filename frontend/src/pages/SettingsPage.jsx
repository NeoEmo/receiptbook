import { useDispatch, useSelector } from 'react-redux'
import FontPicker from '../components/FontPicker'
import StylePicker from '../components/StylePicker'
import { persistStyle, selectStyle, setStyle } from '../features/theme/themeSlice'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useFontSettings } from '../hooks/useFontSettings'
import { runAppearanceTransition } from '../utils/appearanceTransition'

export default function SettingsPage() {
  const dispatch = useDispatch()
  const style = useSelector(selectStyle)
  const { settings: fontSettings, setGlobalFont } = useFontSettings()

  useDocumentTitle('Настройки')

  const handleStyleChange = (value) => {
    runAppearanceTransition(() => {
      dispatch(setStyle(value))
      persistStyle(value)
    })
  }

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
        <div className="card-body space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Чтение</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              По умолчанию берётся шрифт, выбранный автором книги или рецепта. Здесь можно
              переопределить его для себя, а кнопка «Aa» на странице меняет шрифт одной записи.
            </p>
          </div>

          <FontPicker value={fontSettings.global} onChange={setGlobalFont} includeServer />
        </div>
      </section>
    </div>
  )
}
