import { forecast } from './stock'
import type { Medicine } from './types'

export interface CalendarEntry {
  date: string
  kind: 'reorder' | 'runsOut'
  medicine: Medicine
  runsOutOn: string
}

export function upcomingEntries(medicines: Medicine[], today: string): CalendarEntry[] {
  return medicines
    .flatMap((medicine) => {
      const f = forecast(medicine, today)
      return [
        { date: f.reorderOn > today ? f.reorderOn : today, kind: 'reorder' as const, medicine, runsOutOn: f.runsOutOn },
        { date: f.runsOutOn, kind: 'runsOut' as const, medicine, runsOutOn: f.runsOutOn },
      ]
    })
    .filter((e) => e.date >= today && !(e.kind === 'reorder' && e.runsOutOn <= today))
    .sort((a, b) => a.date.localeCompare(b.date) || a.medicine.name.localeCompare(b.medicine.name))
}
