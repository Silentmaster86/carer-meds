import { describe, expect, it } from 'vitest'
import { parseDecimal } from './errorMessage'

describe('parseDecimal', () => {
  it('reads English thousands separators as grouping', () => {
    expect(parseDecimal('1,024', 'en')).toBe(1024)
    expect(parseDecimal('12,000.5', 'en')).toBe(12000.5)
  })

  it('reads a comma as the decimal separator otherwise', () => {
    expect(parseDecimal('1,024', 'pl')).toBe(1.024)
    expect(parseDecimal('0,5', 'en')).toBe(0.5)
    expect(parseDecimal('0,125', 'en')).toBe(0.125)
    expect(parseDecimal(' 28 ', 'pl')).toBe(28)
  })

  it('returns NaN for blank or invalid input', () => {
    expect(parseDecimal('  ', 'en')).toBeNaN()
    expect(parseDecimal('1,2,3', 'pl')).toBeNaN()
  })
})
