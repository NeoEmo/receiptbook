import TabNav from './TabNav'

/**
 * Переключатель разделов админки.
 * @param {{active: 'users'|'categories'}} props
 */
export default function AdminTabs({ active }) {
  return (
    <TabNav
      label="Раздел админки"
      activeKey={active}
      items={[
        { key: 'users', label: 'Пользователи', to: '/admin/users' },
        { key: 'categories', label: 'Категории', to: '/admin/categories' },
      ]}
    />
  )
}
