import { describe, expect, it } from 'vitest'
import type { MedicineInput } from './types'
import { todayIso, validateCollection, validateMedicine, validatePerson } from './validation'

const valid: MedicineInput = {
  name: 'Metformin',
  strength: '500 mg',
  form: 'tablets',
  unitsPerDay: 2,
  stockUnits: 56,
  stockCountedOn: '2026-12-20',
  reorderLeadDays: 7,
  notes: '',
}

describe('validatePerson', () => {
  it('requires a name', () => {
    expect(validatePerson({ name: '  ', gpSurgery: '', pharmacy: '' })).toEqual({ name: 'required' })
    expect(validatePerson({ name: 'Mum', gpSurgery: '', pharmacy: '' })).toEqual({})
  })
})

describe('validateMedicine', () => {
  const today = '2026-12-26'

  it('accepts a complete medicine, including half tablets and zero stock', () => {
    expect(validateMedicine(valid, today)).toEqual({})
    expect(validateMedicine({ ...valid, unitsPerDay: 0.5, stockUnits: 0 }, today)).toEqual({})
  })

  it.each([
    ['name', { name: '' }, 'required'],
    ['unitsPerDay', { unitsPerDay: 0 }, 'positive'],
    ['unitsPerDay', { unitsPerDay: Number.NaN }, 'positive'],
    ['stockUnits', { stockUnits: -1 }, 'notNegative'],
    ['reorderLeadDays', { reorderLeadDays: 1.5 }, 'leadDays'],
    ['reorderLeadDays', { reorderLeadDays: 61 }, 'leadDays'],
    ['stockCountedOn', { stockCountedOn: '2026-13-40' }, 'date'],
    ['stockCountedOn', { stockCountedOn: '2026-12-27' }, 'future'],
  ] as const)('rejects invalid %s', (field, patch, code) => {
    expect(validateMedicine({ ...valid, ...patch }, today)).toEqual({ [field]: code })
  })

  it('accepts dose times entered once each as HH:MM', () => {
    expect(validateMedicine({ ...valid, doseTimes: ['08:00', '20:30'] }, today)).toEqual({})
    expect(validateMedicine({ ...valid, doseTimes: [] }, today)).toEqual({})
  })

  it.each([[['8:00']], [['24:00']], [['']], [['08:00', '08:00']]])('rejects dose times %j', (doseTimes) => {
    expect(validateMedicine({ ...valid, doseTimes }, today)).toEqual({ doseTimes: 'times' })
  })
})

describe('todayIso', () => {
  it('uses the local calendar date', () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05')
  })
})

describe('validateCollection', () => {
  const ok = { collectedOn: '2026-12-22', units: 28 }

  it('accepts a positive number of units between the last count and today', () => {
    expect(validateCollection(ok, '2026-12-20', '2026-12-25')).toEqual({})
    expect(validateCollection({ ...ok, collectedOn: '2026-12-20', units: 0.5 }, '2026-12-20', '2026-12-25')).toEqual({})
  })

  it('rejects zero, negative or missing units', () => {
    for (const units of [0, -1, Number.NaN])
      expect(validateCollection({ ...ok, units }, '2026-12-20', '2026-12-25')).toEqual({ units: 'positive' })
  })

  it('rejects invalid, future or pre-count dates', () => {
    expect(validateCollection({ ...ok, collectedOn: '' }, '2026-12-20', '2026-12-25')).toEqual({ collectedOn: 'date' })
    expect(validateCollection({ ...ok, collectedOn: '2026-12-26' }, '2026-12-20', '2026-12-25')).toEqual({ collectedOn: 'future' })
    expect(validateCollection({ ...ok, collectedOn: '2026-12-19' }, '2026-12-20', '2026-12-25')).toEqual({
      collectedOn: 'beforeCount',
    })
  })
})
