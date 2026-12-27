import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

  it('saves dose reminder times entered in the medicine form', async () => {
    const user = userEvent.setup()
    const repo = createRepository(db)
    const me = await repo.addPerson({ name: 'Me', gpSurgery: '', pharmacy: '' })
    renderApp(`/people/${me.id}/medicines/new`)
    await user.type(await screen.findByLabelText('Medicine name'), 'Metformin')
    await user.type(screen.getByLabelText('Units per day (as prescribed)'), '2')
    await user.type(screen.getByLabelText('Units in stock'), '56')
    await user.click(screen.getByRole('button', { name: 'Add time' }))
    expect(screen.getByLabelText('Time 1')).toHaveValue('')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByLabelText('Time 1')).toHaveFocus()
    expect(screen.getByText('Enter each time once, as HH:MM.')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Time 1'), { target: { value: '13:00' } })
    await user.click(screen.getByRole('button', { name: 'Add time' }))
    fireEvent.change(screen.getByLabelText('Time 2'), { target: { value: '08:00' } })
    await user.click(screen.getByRole('button', { name: 'Add time' }))
    await user.click(screen.getByRole('button', { name: 'Remove time 3' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const card = await screen.findByRole('article', { name: 'Metformin' })
    expect(card).toHaveTextContent('Reminders at 08:00, 13:00')
    expect((await db.medicines.toArray())[0].doseTimes).toEqual(['08:00', '13:00'])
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

  it('lists today’s doses in time order and remembers which were taken', async () => {
    const user = userEvent.setup()
    const repo = createRepository(db)
    const me = await repo.addPerson({ name: 'Me', gpSurgery: '', pharmacy: '' })
    const ramipril = await repo.addMedicine(me.id, { ...medicine('Ramipril', 28), doseTimes: ['08:00', '20:00'] })
    await repo.addMedicine(me.id, { ...medicine('Atorvastatin', 28), doseTimes: ['07:30'] })
    await repo.addMedicine(me.id, medicine('Paracetamol', 28))
    renderApp()

    const doses = await screen.findByRole('region', { name: 'Doses today' })
    const boxes = within(doses).getAllByRole('checkbox')
    expect(boxes.map((b) => b.closest('label')?.textContent)).toEqual([
      '07:30AtorvastatinMe',
      '08:00RamiprilMe',
      '20:00RamiprilMe',
    ])
    await user.click(within(doses).getByRole('checkbox', { name: /08:00.*Ramipril/ }))
    await screen.findByRole('checkbox', { name: /08:00.*Ramipril/, checked: true })
    expect(await repo.listDosesOn(todayIso())).toMatchObject([{ medicineId: ramipril.id, time: '08:00' }])
    expect(await db.medicines.get(ramipril.id)).toMatchObject({ stockUnits: 28 })

    await user.click(screen.getByRole('checkbox', { name: /08:00.*Ramipril/ }))
    await screen.findByRole('checkbox', { name: /08:00.*Ramipril/, checked: false })
    expect(await repo.listDosesOn(todayIso())).toEqual([])
  })

  it('starts a fresh dose checklist when the day changes while Today is open', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      vi.setSystemTime(new Date(2026, 11, 26, 23, 59, 30))
      const repo = createRepository(db)
      const me = await repo.addPerson({ name: 'Me', gpSurgery: '', pharmacy: '' })
      const ramipril = await repo.addMedicine(me.id, { ...medicine('Ramipril', 28), doseTimes: ['08:00'] })
      await repo.setDoseTaken(ramipril.id, '2026-12-26', '08:00', true)
      renderApp()
      expect(await screen.findByRole('checkbox', { name: /08:00.*Ramipril/, checked: true })).toBeInTheDocument()

      vi.setSystemTime(new Date(2026, 11, 27, 0, 0, 5))
      act(() => {
        window.dispatchEvent(new Event('focus'))
      })
      expect(await screen.findByRole('checkbox', { name: /08:00.*Ramipril/, checked: false })).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('points to adding a person when there is no data yet', async () => {
    renderApp()
    expect(await screen.findByText(/Add yourself or the people you care for/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Add person' })).toHaveAttribute('href', '/people/new')
  })
})

describe('Calendar and GP list', () => {
  it('lists upcoming dates by month and offers an .ics download', async () => {
    const repo = createRepository(db)
    const mum = await repo.addPerson({ name: 'Mum', gpSurgery: '', pharmacy: '' })
    await repo.addMedicine(mum.id, medicine('Ramipril', 10))
    renderApp('/calendar')

    const reorder = addDays(todayIso(), 3)
    expect(await screen.findByText('Order repeat prescription: Ramipril')).toBeInTheDocument()
    expect(screen.getByText('Runs out: Ramipril')).toBeInTheDocument()
    expect(document.querySelector(`time[datetime="${reorder}"]`)).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Download calendar file (.ics)' })).toBeInTheDocument()
  })

  it('offers the .ics download for daily dose reminders even without reorder dates', async () => {
    const repo = createRepository(db)
    const me = await repo.addPerson({ name: 'Me', gpSurgery: '', pharmacy: '' })
    await repo.addMedicine(me.id, { ...medicine('Ramipril', 0), doseTimes: ['08:00'] })
    renderApp('/calendar')

    expect(await screen.findByText('Runs out: Ramipril')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download calendar file (.ics)' })).toBeInTheDocument()
  })

  it('hides the .ics download when only run-out dates remain', async () => {
    const repo = createRepository(db)
    const mum = await repo.addPerson({ name: 'Mum', gpSurgery: '', pharmacy: '' })
    await repo.addMedicine(mum.id, { ...medicine('Ramipril', 0), stockUnits: 0 })
    renderApp('/calendar')

    expect(await screen.findByText('Runs out: Ramipril')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Download calendar file (.ics)' })).toBeNull()
  })

  it('shows a printable list of medicines as entered', async () => {
    const repo = createRepository(db)
    const mum = await repo.addPerson({ name: 'Mum', gpSurgery: 'Riverside Surgery', pharmacy: '' })
    await repo.addMedicine(mum.id, { ...medicine('Metformin', 56), strength: '500 mg', unitsPerDay: 0.5, notes: 'With food' })
    renderApp(`/people/${mum.id}`)

    const user = userEvent.setup()
    await user.click(await screen.findByRole('link', { name: 'Medicine list for the GP' }))
    expect(await screen.findByRole('heading', { name: 'Medicine list: Mum' })).toBeInTheDocument()
    expect(screen.getByText('Riverside Surgery')).toBeInTheDocument()
    const row = screen.getByRole('row', { name: /Metformin/ })
    expect(row).toHaveTextContent('500 mg')
    expect(row).toHaveTextContent('0.5')
    expect(row).toHaveTextContent('With food')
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
