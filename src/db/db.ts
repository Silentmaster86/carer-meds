import Dexie, { type EntityTable } from 'dexie'
import type { Medicine, Person } from './types'

export class CarerMedsDb extends Dexie {
  people!: EntityTable<Person, 'id'>
  medicines!: EntityTable<Medicine, 'id'>

  constructor(name = 'carer-meds') {
    super(name)
    this.version(1).stores({
      people: 'id, name',
      medicines: 'id, personId, name',
    })
  }
}

export const db = new CarerMedsDb()
