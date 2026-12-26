import type { Medicine } from './types'

export type StockStatus = 'out' | 'reorder' | 'soon' | 'ok'

export interface StockForecast {
  unitsLeft: number
  runsOutOn: string
  reorderOn: string
  status: StockStatus
}

export const SOON_DAYS = 7
const MAX_DAYS_COVERED = 36_500

const DAY_MS = 86_400_000
const toUtc = (iso: string) => Date.parse(`${iso}T00:00:00Z`)

export const addDays = (iso: string, days: number) => new Date(toUtc(iso) + days * DAY_MS).toISOString().slice(0, 10)

export const daysBetween = (from: string, to: string) => Math.round((toUtc(to) - toUtc(from)) / DAY_MS)

const round = (n: number) => Math.round(n * 1e6) / 1e6

type StockFields = Pick<Medicine, 'unitsPerDay' | 'stockUnits' | 'stockCountedOn' | 'reorderLeadDays'>

export function stockOn(medicine: StockFields, date: string): number {
  const elapsed = Math.max(0, daysBetween(medicine.stockCountedOn, date))
  return Math.max(0, round(medicine.stockUnits - medicine.unitsPerDay * elapsed))
}

export function forecast(medicine: StockFields, today: string): StockForecast {
  const daysCovered = Math.min(MAX_DAYS_COVERED, Math.floor(medicine.stockUnits / medicine.unitsPerDay + 1e-9))
  const runsOutOn = addDays(medicine.stockCountedOn, daysCovered)
  const reorderOn = addDays(runsOutOn, -medicine.reorderLeadDays)
  const status: StockStatus =
    today >= runsOutOn ? 'out' : today >= reorderOn ? 'reorder' : daysBetween(today, reorderOn) <= SOON_DAYS ? 'soon' : 'ok'
  return { unitsLeft: stockOn(medicine, today), runsOutOn, reorderOn, status }
}
