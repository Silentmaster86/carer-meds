import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, forecast, stockOn } from './stock'

const ramipril = { unitsPerDay: 1, stockUnits: 28, stockCountedOn: '2026-12-01', reorderLeadDays: 7 }

describe('date helpers', () => {
  it('adds days across months, years and DST changes', () => {
    expect(addDays('2026-12-25', 10)).toBe('2027-01-04')
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
    expect(daysBetween('2026-12-01', '2027-01-01')).toBe(31)
  })
})

describe('forecast', () => {
  it('works out the run-out and reorder dates from the entered stock', () => {
    expect(forecast(ramipril, '2026-12-01')).toEqual({
      unitsLeft: 28,
      runsOutOn: '2026-12-29',
      reorderOn: '2026-12-22',
      status: 'ok',
    })
  })

  it('handles fractional daily use without floating-point drift', () => {
    expect(forecast({ ...ramipril, unitsPerDay: 0.5 }, '2026-12-01').runsOutOn).toBe('2027-01-26')
    expect(forecast({ ...ramipril, unitsPerDay: 0.1, stockUnits: 0.3 }, '2026-12-01').runsOutOn).toBe('2026-12-04')
    expect(forecast({ ...ramipril, unitsPerDay: 2, stockUnits: 5 }, '2026-12-01').runsOutOn).toBe('2026-12-03')
  })

  it('caps the run-out date at 100 years for tiny daily amounts', () => {
    expect(forecast({ ...ramipril, unitsPerDay: 0.0000001, stockUnits: 30 }, '2026-12-01')).toMatchObject({
      runsOutOn: '2126-11-07',
      status: 'ok',
    })
  })

  it('moves from ok to soon, reorder and out as the days pass', () => {
    expect(forecast(ramipril, '2026-12-14').status).toBe('ok')
    expect(forecast(ramipril, '2026-12-15').status).toBe('soon')
    expect(forecast(ramipril, '2026-12-21').status).toBe('soon')
    expect(forecast(ramipril, '2026-12-22').status).toBe('reorder')
    expect(forecast(ramipril, '2026-12-28').status).toBe('reorder')
    expect(forecast(ramipril, '2026-12-29').status).toBe('out')
  })

  it('treats zero stock as out and a zero lead time as reorder on the run-out day', () => {
    expect(forecast({ ...ramipril, stockUnits: 0 }, '2026-12-01').status).toBe('out')
    expect(forecast({ ...ramipril, reorderLeadDays: 0 }, '2026-12-28').status).toBe('soon')
  })
})

describe('stockOn', () => {
  it('subtracts the daily use since the count and never goes below zero', () => {
    expect(stockOn(ramipril, '2026-12-01')).toBe(28)
    expect(stockOn(ramipril, '2026-12-11')).toBe(18)
    expect(stockOn(ramipril, '2027-02-01')).toBe(0)
    expect(stockOn(ramipril, '2026-11-20')).toBe(28)
    expect(stockOn({ ...ramipril, unitsPerDay: 0.1, stockUnits: 1 }, '2026-12-04')).toBe(0.7)
  })
})
