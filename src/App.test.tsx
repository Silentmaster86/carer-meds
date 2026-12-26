import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AppRoutes } from './App'
import { CarerMedsDb } from './db/db'
import { RepositoryProvider } from './db/RepositoryContext'
import { createRepository } from './db/repository'
import { addDays } from './db/stock'
import type { MedicineInput } from './db/types'
import { todayIso } from './db/validation'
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

    const card = await screen.findByRole('article', { name: /Metformin 500 mg/ })
    expect(card).toHaveTextContent('0.5 per day')
    expect(card).toHaveTextContent('56 in stock on')
    expect(await db.medicines.count()).toBe(1)
  })
})

const medicine = (name: string, stockUnits: number, stockCountedOn = todayIso()): MedicineInput => ({
  name,
  strength: '',
  form: '',
  unitsPerDay: 1,
  stockUnits,
  stockCountedOn,
  reorderLeadDays: 7,
  notes: '',
})

describe('Today', () => {
  it('groups medicines by when they need reordering', async () => {
    const repo = createRepository(db)
    const mum = await repo.addPerson({ name: 'Mum', gpSurgery: '', pharmacy: '' })
    const dad = await repo.addPerson({ name: 'Dad', gpSurgery: '', pharmacy: '' })
    await repo.addMedicine(mum.id, medicine('Ramipril', 3))
    await repo.addMedicine(dad.id, medicine('Atorvastatin', 10))
    await repo.addMedicine(dad.id, medicine('Amlodipine', 90))
    await repo.addMedicine(mum.id, medicine('Metformin', 0))
    renderApp()

    const now = await screen.findByRole('region', { name: 'Reorder now' })
    expect(within(now).getAllByRole('article').map((a) => a.querySelector('strong')?.textContent)).toEqual([
      'Metformin',
      'Ramipril',
    ])
    expect(within(now).getByRole('article', { name: 'Metformin' })).toHaveTextContent('Out of stock')
    expect(within(now).getByRole('article', { name: 'Ramipril' })).toHaveTextContent('Mum')
    const soon = screen.getByRole('region', { name: 'Reorder in the next 7 days' })
    expect(within(soon).getByRole('article', { name: 'Atorvastatin' })).toHaveTextContent('Dad')
    expect(within(screen.getByRole('region', { name: 'Enough stock' })).getByRole('article', { name: 'Amlodipine' })).toBeInTheDocument()
  })

  it('records a pharmacy collection and updates the stock', async () => {
    const user = userEvent.setup()
    const repo = createRepository(db)
    const mum = await repo.addPerson({ name: 'Mum', gpSurgery: '', pharmacy: '' })
    const ramipril = await repo.addMedicine(mum.id, medicine('Ramipril', 3, addDays(todayIso(), -2)))
    renderApp()

    await user.click(await screen.findByRole('link', { name: 'Record collection: Ramipril' }))
    expect(await screen.findByText(/^About 1 in stock on/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByLabelText('Units collected')).toHaveFocus()
    await user.type(screen.getByLabelText('Units collected'), '28')
    expect(screen.getByText('Stock after this collection: 29')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('heading', { name: 'Mum' })).toBeInTheDocument()
    expect(await db.medicines.get(ramipril.id)).toMatchObject({ stockUnits: 29, stockCountedOn: todayIso() })
    expect(screen.getByRole('article', { name: 'Ramipril' })).toHaveTextContent('Enough stock')
  })

  it('points to adding a person when there is no data yet', async () => {
    renderApp()
    expect(await screen.findByText(/Add the people you care for/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Add person' })).toHaveAttribute('href', '/people/new')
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
