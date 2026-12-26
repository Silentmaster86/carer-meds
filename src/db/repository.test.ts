import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CarerMedsDb } from './db'
import { createRepository } from './repository'
import type { MedicineInput } from './types'

const medicine = (name: string): MedicineInput => ({
  name,
  strength: '',
  form: '',
  unitsPerDay: 1,
  stockUnits: 28,
  stockCountedOn: '2026-12-20',
  reorderLeadDays: 7,
  notes: '',
})

let db: CarerMedsDb

beforeEach(() => {
  db = new CarerMedsDb(`test-${crypto.randomUUID()}`)
})
afterEach(async () => {
  await db.delete()
})

describe('repository', () => {
  it('lists people and their medicines alphabetically', async () => {
    const repo = createRepository(db)
    const mum = await repo.addPerson({ name: 'Mum', gpSurgery: '', pharmacy: '' })
    await repo.addPerson({ name: 'Dad', gpSurgery: '', pharmacy: '' })
    await repo.addMedicine(mum.id, medicine('Ramipril'))
    await repo.addMedicine(mum.id, medicine('Amlodipine'))

    expect((await repo.listPeople()).map((p) => p.name)).toEqual(['Dad', 'Mum'])
    expect((await repo.listMedicines(mum.id)).map((m) => m.name)).toEqual(['Amlodipine', 'Ramipril'])
  })

  it('deletes a person together with their medicines only', async () => {
    const repo = createRepository(db)
    const mum = await repo.addPerson({ name: 'Mum', gpSurgery: '', pharmacy: '' })
    const dad = await repo.addPerson({ name: 'Dad', gpSurgery: '', pharmacy: '' })
    await repo.addMedicine(mum.id, medicine('Ramipril'))
    await repo.addMedicine(dad.id, medicine('Atorvastatin'))

    await repo.deletePerson(mum.id)

    expect(await db.people.count()).toBe(1)
    expect((await db.medicines.toArray()).map((m) => m.name)).toEqual(['Atorvastatin'])
  })

  it('refuses a medicine for an unknown person', async () => {
    const repo = createRepository(db)
    await expect(repo.addMedicine('missing', medicine('Ramipril'))).rejects.toThrow('Unknown person')
    expect(await db.medicines.count()).toBe(0)
  })
})
