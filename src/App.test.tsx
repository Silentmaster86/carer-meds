import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AppRoutes } from './App'
import { CarerMedsDb } from './db/db'
import { RepositoryProvider } from './db/RepositoryContext'
import { detectLanguage, I18nProvider } from './i18n/I18nContext'

let db: CarerMedsDb

beforeEach(() => {
  db = new CarerMedsDb(`ui-${crypto.randomUUID()}`)
  localStorage.setItem('carer-meds.language', 'en')
})
afterEach(async () => {
  await db.delete()
})

const renderApp = (path = '/') =>
  render(
    <I18nProvider>
      <RepositoryProvider db={db}>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </RepositoryProvider>
    </I18nProvider>,
  )

describe('App', () => {
  it('moves focus to the first invalid field when saving fails', async () => {
    const user = userEvent.setup()
    renderApp('/people/new')
    await user.click(await screen.findByRole('button', { name: 'Save' }))
    expect(screen.getByLabelText('Name')).toHaveFocus()
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('This field is required.')
  })

  it('shows the disclaimer until it is accepted', async () => {
    const user = userEvent.setup()
    renderApp()
    expect(screen.getByRole('region', { name: 'Before you start' })).toHaveTextContent('does not give medical advice')
    await user.click(screen.getByRole('button', { name: 'I understand' }))
    expect(screen.queryByRole('region', { name: 'Before you start' })).not.toBeInTheDocument()
    expect(localStorage.getItem('carer-meds.disclaimer-accepted')).toBe('1')
  })

  it('adds a person and a medicine', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(await screen.findByRole('link', { name: 'Add person' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('This field is required.')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Name'), 'Mum')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('heading', { name: 'Mum' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Add medicine' }))
    await user.type(await screen.findByLabelText('Medicine name'), 'Metformin')
    await user.type(screen.getByLabelText(/^Strength/), '500 mg')
    await user.type(screen.getByLabelText('Units per day (as prescribed)'), '0,5')
    await user.type(screen.getByLabelText('Units in stock'), '56')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const card = await screen.findByRole('link', { name: /Metformin 500 mg/ })
    expect(card).toHaveTextContent('0.5 per day')
    expect(card).toHaveTextContent('56 in stock on')
    expect(await db.medicines.count()).toBe(1)
  })
})

describe('detectLanguage', () => {
  it('prefers the stored choice, then a Polish browser, then English', () => {
    expect(detectLanguage('en', ['pl-PL'])).toBe('en')
    expect(detectLanguage(null, ['pl-PL', 'en'])).toBe('pl')
    expect(detectLanguage('de', ['en-GB'])).toBe('en')
    expect(detectLanguage(null, ['en-GB', 'pl-PL'])).toBe('en')
    expect(detectLanguage(null, ['de-DE', 'pl'])).toBe('pl')
    expect(detectLanguage(null, ['de-DE'])).toBe('en')
  })
})
