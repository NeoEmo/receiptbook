// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import NotificationItem from './NotificationItem'

const unread = {
  id: 7,
  type: 'PROPOSAL_CREATED',
  payload: 'Новое предложение к рецепту «Каша»',
  createdAt: '2026-12-12T20:05:00Z',
  readAt: null,
}

describe('NotificationItem', () => {
  it('помечает непрочитанное и отдаёт id по кнопке', () => {
    const onRead = vi.fn()

    render(
      <ul>
        <NotificationItem notification={unread} onRead={onRead} />
      </ul>,
    )

    expect(screen.getByText('новое')).toBeInTheDocument()
    expect(screen.getByText('Новое предложение')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Прочитано' }))

    expect(onRead).toHaveBeenCalledWith(7)
  })

  it('не предлагает отметку для прочитанного', () => {
    render(
      <ul>
        <NotificationItem
          notification={{ ...unread, readAt: '2026-12-12T21:00:00Z' }}
          onRead={vi.fn()}
        />
      </ul>,
    )

    expect(screen.queryByText('новое')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Прочитано' })).not.toBeInTheDocument()
  })

  it('показывает тип по умолчанию для неизвестного значения', () => {
    render(
      <ul>
        <NotificationItem notification={{ ...unread, type: 'UNKNOWN_TYPE' }} />
      </ul>,
    )

    expect(screen.getByText('Уведомление')).toBeInTheDocument()
  })
})
