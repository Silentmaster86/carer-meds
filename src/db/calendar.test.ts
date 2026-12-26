import { describe, expect, it } from 'vitest'
import { upcomingEntries } from './calendar'
import type { Medicine } from './types'

const med = (name: string, stockUnits: number): Medicine => ({
  id: name,
  personId: 'p',
  name,
  strength: '',
  form: '',
  unitsPerDay: 1,
  stockUnits,
  stockCountedOn: '2026-12-01',
  reorderLeadDays: 7,
  notes: '',
  createdAt: '',
})

describe('upcomingEntries', () => {
  it('lists future reorder and run-out dates in date order', () => {
    const list = upcomingEntries([med('Ramipril', 28), med('Amlodipine', 20)], '2026-12-05')
    expect(list.map((e) => [e.date, e.kind, e.medicine.name])).toEqual([
      ['2026-12-14', 'reorder', 'Amlodipine'],
      ['2026-12-21', 'runsOut', 'Amlodipine'],
      ['2026-12-22', 'reorder', 'Ramipril'],
      ['2026-12-29', 'runsOut', 'Ramipril'],
    ])
  })

  it('moves an overdue reorder to today and drops medicines that already ran out', () => {
    const list = upcomingEntries([med('Ramipril', 28), med('Empty', 2)], '2026-12-25')
    expect(list.map((e) => [e.date, e.kind, e.medicine.name])).toEqual([
      ['2026-12-25', 'reorder', 'Ramipril'],
      ['2026-12-29', 'runsOut', 'Ramipril'],
    ])
  })
})
