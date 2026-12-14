import { Link } from 'react-router-dom'

/**
 * Вкладки-ссылки. У вкладки может быть дополнительное действие справа от
 * подписи — например, шестерёнка с настройками списка.
 * @param {object} props
 * @param {Array<{key: string, label: string, to: string, action?: import('react').ReactNode}>} props.items
 * @param {string} props.activeKey
 * @param {string} [props.label]
 */
export default function TabNav({ items, activeKey, label = 'Разделы' }) {
  return (
    <nav aria-label={label} className="tab-nav">
      {items.map((item) => {
        const isActive = item.key === activeKey

        return (
          <div key={item.key} className="flex items-center">
            <Link
              to={item.to}
              aria-current={isActive ? 'page' : undefined}
              className={isActive ? 'tab-link tab-link-active' : 'tab-link'}
            >
              {item.label}
            </Link>
            {item.action}
          </div>
        )
      })}
    </nav>
  )
}
