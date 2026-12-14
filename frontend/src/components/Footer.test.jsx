// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Footer from './Footer'
import { FOOTER_LINKS } from './FooterInfoDialog'

describe('Footer', () => {
  it('показывает название проекта и кнопки', () => {
    render(<Footer />)

    expect(screen.getByText('ReceiptBook — учебный нейро-проект')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'О проекте' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Контакты' })).toBeTruthy()
  })

  it('открывает «О проекте» и закрывается кнопкой', () => {
    render(<Footer />)

    fireEvent.click(screen.getByRole('button', { name: 'О проекте' }))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('О проекте')).toBeTruthy()
    expect(within(dialog).getByText(/Frontend часть/)).toBeTruthy()
    expect(within(dialog).queryByText(/Fronted/)).toBeNull()

    const hexlet = within(dialog).getByRole('link', { name: 'Хекслет' })
    expect(hexlet.getAttribute('href')).toBe(FOOTER_LINKS.hexlet)
    expect(hexlet.getAttribute('target')).toBe('_blank')
    expect(hexlet.getAttribute('rel')).toContain('noreferrer')

    fireEvent.click(within(dialog).getByRole('button', { name: 'Закрыть' }))

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('показывает контакты со ссылками', () => {
    render(<Footer />)

    fireEvent.click(screen.getByRole('button', { name: 'Контакты' }))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('Контакты')).toBeTruthy()

    const mail = within(dialog).getByRole('link', { name: /ochenash14@gmail\.com/ })
    expect(mail.getAttribute('href')).toBe('mailto:ochenash14@gmail.com')

    const telegram = within(dialog).getByRole('link', { name: /Telegram/ })
    expect(telegram.getAttribute('href')).toBe('https://t.me/ImLunev')
    expect(telegram.getAttribute('target')).toBe('_blank')

    const github = within(dialog).getByRole('link', { name: /GitHub/ })
    expect(github.getAttribute('href')).toBe('https://github.com/NeoEmo/receiptbook')
  })

  it('закрывается по Escape', () => {
    render(<Footer />)

    fireEvent.click(screen.getByRole('button', { name: 'Контакты' }))
    expect(screen.getByRole('dialog')).toBeTruthy()

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
