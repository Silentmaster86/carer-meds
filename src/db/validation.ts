import type { MedicineInput, PersonInput } from './types'

export type FieldErrors<T> = Partial<Record<keyof T, string>>

export function todayIso(date = new Date()): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

const isIsoDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))

export function validatePerson(input: PersonInput): FieldErrors<PersonInput> {
  const errors: FieldErrors<PersonInput> = {}
  if (!input.name.trim()) errors.name = 'required'
  return errors
}

export function validateMedicine(input: MedicineInput, today = todayIso()): FieldErrors<MedicineInput> {
  const errors: FieldErrors<MedicineInput> = {}
  if (!input.name.trim()) errors.name = 'required'
  if (!Number.isFinite(input.unitsPerDay) || input.unitsPerDay <= 0) errors.unitsPerDay = 'positive'
  if (!Number.isFinite(input.stockUnits) || input.stockUnits < 0) errors.stockUnits = 'notNegative'
  if (!Number.isInteger(input.reorderLeadDays) || input.reorderLeadDays < 0 || input.reorderLeadDays > 60)
    errors.reorderLeadDays = 'leadDays'
  if (!isIsoDate(input.stockCountedOn)) errors.stockCountedOn = 'date'
  else if (input.stockCountedOn > today) errors.stockCountedOn = 'future'
  return errors
}

export const hasErrors = (errors: object) => Object.keys(errors).length > 0
