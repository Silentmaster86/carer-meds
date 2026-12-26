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

  it('adds a pharmacy collection to the stock left on that day', async () => {
    const repo = createRepository(db)
    const mum = await repo.addPerson({ name: 'Mum', gpSurgery: '', pharmacy: '' })
    const ramipril = await repo.addMedicine(mum.id, medicine('Ramipril'))

    await repo.recordCollection(ramipril.id, { collectedOn: '2026-12-30', units: 28 })

    const updated = await db.medicines.get(ramipril.id)
    expect(updated).toMatchObject({ stockUnits: 46, stockCountedOn: '2026-12-30' })
    expect(await repo.listCollections(ramipril.id)).toEqual([
      expect.objectContaining({ medicineId: ramipril.id, personId: mum.id, collectedOn: '2026-12-30', units: 28 }),
    ])
  })

  it('refuses a collection dated before the last stock count', async () => {
    const repo = createRepository(db)
    const mum = await repo.addPerson({ name: 'Mum', gpSurgery: '', pharmacy: '' })
    const ramipril = await repo.addMedicine(mum.id, medicine('Ramipril'))

    await expect(repo.recordCollection(ramipril.id, { collectedOn: '2026-12-19', units: 28 })).rejects.toThrow()
    expect(await db.collections.count()).toBe(0)
    expect((await db.medicines.get(ramipril.id))?.stockUnits).toBe(28)
  })

  it('lists collections newest first and deletes them with the medicine or person', async () => {
    const repo = createRepository(db)
    const mum = await repo.addPerson({ name: 'Mum', gpSurgery: '', pharmacy: '' })
    const ramipril = await repo.addMedicine(mum.id, medicine('Ramipril'))
    const statin = await repo.addMedicine(mum.id, medicine('Atorvastatin'))
    await repo.recordCollection(ramipril.id, { collectedOn: '2026-12-21', units: 7 })
    await repo.recordCollection(ramipril.id, { collectedOn: '2026-12-23', units: 14 })
    await repo.recordCollection(statin.id, { collectedOn: '2026-12-21', units: 28 })

    expect((await repo.listCollections(ramipril.id)).map((c) => c.units)).toEqual([14, 7])

    await repo.deleteMedicine(ramipril.id)
    expect((await db.collections.toArray()).map((c) => c.medicineId)).toEqual([statin.id])

    await repo.deletePerson(mum.id)
    expect(await db.collections.count()).toBe(0)
  })

  it('marks a dose as taken once per day and time, and clears it on deletion', async () => {
    const repo = createRepository(db)
    const mum = await repo.addPerson({ name: 'Mum', gpSurgery: '', pharmacy: '' })
    const ramipril = await repo.addMedicine(mum.id, { ...medicine('Ramipril'), doseTimes: ['08:00', '20:00'] })
    await repo.setDoseTaken(ramipril.id, '2026-12-26', '08:00', true)
    await repo.setDoseTaken(ramipril.id, '2026-12-26', '08:00', true)
    await repo.setDoseTaken(ramipril.id, '2026-12-26', '20:00', true)
    await repo.setDoseTaken(ramipril.id, '2026-12-26', '20:00', false)
    expect((await repo.listDosesOn('2026-12-26')).map((d) => [d.time, d.personId])).toEqual([['08:00', mum.id]])
    expect(await repo.listDosesOn('2026-12-27')).toEqual([])
    expect(await db.medicines.get(ramipril.id)).toMatchObject({ stockUnits: 28 })

    await repo.deleteMedicine(ramipril.id)
    expect(await db.doses.count()).toBe(0)
    const atorvastatin = await repo.addMedicine(mum.id, { ...medicine('Atorvastatin'), doseTimes: ['22:00'] })
    await repo.setDoseTaken(atorvastatin.id, '2026-12-26', '22:00', true)
    await repo.deletePerson(mum.id)
    expect(await db.doses.count()).toBe(0)
  })
})
