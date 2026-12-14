// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import StylePicker from './StylePicker'

describe('StylePicker', () => {
  it('показывает все четыре темы и отдаёт выбранную', () => {
    const onChange = vi.fn()

    render(<StylePicker value="classic" onChange={onChange} />)

    expect(screen.getAllByRole('radio')).toHaveLength(4)

    for (const label of ['Бумага', 'Классика', 'Сад', 'Хвойный лес']) {
      expect(screen.getByText(label)).toBeTruthy()
    }

    fireEvent.click(screen.getByText('Хвойный лес'))

    expect(onChange).toHaveBeenCalledWith('pine')
  })

  it('отмечает активную тему', () => {
    render(<StylePicker value="pine" onChange={() => {}} />)

    const active = screen
      .getAllByRole('radio')
      .filter((radio) => radio.getAttribute('aria-checked') === 'true')

    expect(active).toHaveLength(1)
    expect(active[0].textContent).toContain('Хвойный лес')
  })
})
