import { describe, expect, it } from 'vitest'
import type { MedicineInput } from './types'
import { todayIso, validateMedicine, validatePerson } from './validation'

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
})

describe('todayIso', () => {
  it('uses the local calendar date', () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05')
  })
})
