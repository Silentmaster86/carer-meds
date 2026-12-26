import type { CarerMedsDb } from './db'
import { stockOn } from './stock'
import type { Collection, CollectionInput, Dose, Medicine, MedicineInput, Person, PersonInput } from './types'

const now = () => new Date().toISOString()

export const doseId = (medicineId: string, date: string, time: string) => `${medicineId}|${date}|${time}`

export function createRepository(db: CarerMedsDb) {
  return {
    async addPerson(input: PersonInput): Promise<Person> {
      const person: Person = { ...input, id: crypto.randomUUID(), createdAt: now() }
      await db.people.add(person)
      return person
    },

    async updatePerson(id: string, input: PersonInput): Promise<void> {
      await db.people.update(id, input)
    },

    async deletePerson(id: string): Promise<void> {
      await db.transaction('rw', [db.people, db.medicines, db.collections, db.doses], async () => {
        await db.doses.where('personId').equals(id).delete()
        await db.collections.where('personId').equals(id).delete()
        await db.medicines.where('personId').equals(id).delete()
        await db.people.delete(id)
      })
    },

    async addMedicine(personId: string, input: MedicineInput): Promise<Medicine> {
      const medicine: Medicine = { ...input, id: crypto.randomUUID(), personId, createdAt: now() }
      await db.transaction('rw', db.people, db.medicines, async () => {
        if (!(await db.people.get(personId))) throw new Error(`Unknown person ${personId}`)
        await db.medicines.add(medicine)
      })
      return medicine
    },

    async updateMedicine(id: string, input: MedicineInput): Promise<void> {
      await db.medicines.update(id, input)
    },

    async deleteMedicine(id: string): Promise<void> {
      await db.transaction('rw', db.medicines, db.collections, db.doses, async () => {
        await db.doses.where('medicineId').equals(id).delete()
        await db.collections.where('medicineId').equals(id).delete()
        await db.medicines.delete(id)
      })
    },

    async setDoseTaken(medicineId: string, date: string, time: string, taken: boolean): Promise<void> {
      const id = doseId(medicineId, date, time)
      if (!taken) {
        await db.doses.delete(id)
        return
      }
      await db.transaction('rw', db.medicines, db.doses, async () => {
        const medicine = await db.medicines.get(medicineId)
        if (!medicine) throw new Error(`Unknown medicine ${medicineId}`)
        const dose: Dose = { id, medicineId, personId: medicine.personId, date, time, takenAt: now() }
        await db.doses.put(dose)
      })
    },

    listDosesOn(date: string): Promise<Dose[]> {
      return db.doses.where('date').equals(date).toArray()
    },

    async recordCollection(medicineId: string, input: CollectionInput): Promise<Collection> {
      return db.transaction('rw', db.medicines, db.collections, async () => {
        const medicine = await db.medicines.get(medicineId)
        if (!medicine) throw new Error(`Unknown medicine ${medicineId}`)
        if (input.collectedOn < medicine.stockCountedOn) throw new Error('Collection is before the last stock count')
        const collection: Collection = { ...input, id: crypto.randomUUID(), medicineId, personId: medicine.personId, createdAt: now() }
        await db.collections.add(collection)
        await db.medicines.update(medicineId, {
          stockUnits: Math.round((stockOn(medicine, input.collectedOn) + input.units) * 1e6) / 1e6,
          stockCountedOn: input.collectedOn,
        })
        return collection
      })
    },

    listCollections(medicineId: string): Promise<Collection[]> {
      return db.collections.where('medicineId').equals(medicineId).reverse().sortBy('collectedOn')
    },

    listPeople(): Promise<Person[]> {
      return db.people.orderBy('name').toArray()
    },

    listMedicines(personId: string): Promise<Medicine[]> {
      return db.medicines.where('personId').equals(personId).sortBy('name')
    },
  }
}

export type Repository = ReturnType<typeof createRepository>
