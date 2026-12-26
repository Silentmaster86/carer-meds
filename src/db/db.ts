import Dexie, { type EntityTable } from 'dexie'
import type { Collection, Dose, Medicine, Person } from './types'

export class CarerMedsDb extends Dexie {
  people!: EntityTable<Person, 'id'>
  medicines!: EntityTable<Medicine, 'id'>
  collections!: EntityTable<Collection, 'id'>
  doses!: EntityTable<Dose, 'id'>

  constructor(name = 'carer-meds') {
    super(name)
    this.version(1).stores({
      people: 'id, name',
      medicines: 'id, personId, name',
    })
    this.version(2).stores({
      collections: 'id, medicineId, personId, collectedOn',
    })
    this.version(3).stores({
      doses: 'id, medicineId, personId, date',
    })
  }
}

export const db = new CarerMedsDb()
