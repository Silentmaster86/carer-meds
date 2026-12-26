export interface Person {
  id: string
  name: string
  gpSurgery: string
  pharmacy: string
  createdAt: string
}

export interface Medicine {
  id: string
  personId: string
  name: string
  strength: string
  form: string
  unitsPerDay: number
  stockUnits: number
  stockCountedOn: string
  reorderLeadDays: number
  notes: string
  doseTimes?: string[]
  createdAt: string
}

export interface Collection {
  id: string
  medicineId: string
  personId: string
  collectedOn: string
  units: number
  createdAt: string
}

export type PersonInput = Pick<Person, 'name' | 'gpSurgery' | 'pharmacy'>
export type MedicineInput = Omit<Medicine, 'id' | 'personId' | 'createdAt'>
export type CollectionInput = Pick<Collection, 'collectedOn' | 'units'>

export interface Dose {
  id: string
  medicineId: string
  personId: string
  date: string
  time: string
  takenAt: string
}
