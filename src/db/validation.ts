import type { CollectionInput, MedicineInput, PersonInput } from './types'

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
  const times = input.doseTimes ?? []
  if (times.some((t) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(t)) || new Set(times).size !== times.length)
    errors.doseTimes = 'times'
  return errors
}

export function validateCollection(
  input: CollectionInput,
  stockCountedOn: string,
  today = todayIso(),
): FieldErrors<CollectionInput> {
  const errors: FieldErrors<CollectionInput> = {}
  if (!Number.isFinite(input.units) || input.units <= 0) errors.units = 'positive'
  if (!isIsoDate(input.collectedOn)) errors.collectedOn = 'date'
  else if (input.collectedOn > today) errors.collectedOn = 'future'
  else if (input.collectedOn < stockCountedOn) errors.collectedOn = 'beforeCount'
  return errors
}

export const hasErrors = (errors: object) => Object.keys(errors).length > 0
