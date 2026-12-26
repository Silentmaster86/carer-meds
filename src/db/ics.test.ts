import { describe, expect, it } from 'vitest'
import { buildIcs } from './ics'

const now = new Date('2026-12-26T10:15:30.123Z')

describe('buildIcs', () => {
  it('writes one all-day event with a 9:00 reminder per entry', () => {
    const ics = buildIcs([{ uid: 'm1-reorder@carer-meds', date: '2026-12-31', summary: 'Order Ramipril', description: 'Runs out' }], now)
    expect(ics.split('\r\n')).toEqual([
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Carer Meds//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:m1-reorder@carer-meds',
      'DTSTAMP:20261226T101530Z',
      'DTSTART;VALUE=DATE:20261231',
      'DTEND;VALUE=DATE:20270101',
      'SUMMARY:Order Ramipril',
      'DESCRIPTION:Runs out',
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:Order Ramipril',
      'TRIGGER:PT9H',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ])
  })

  it('escapes special characters and folds long lines at 75 bytes', () => {
    const summary = 'Zamów receptę: Metformina 500 mg; tabletki, 2 dziennie\\ druga linia\nż'.repeat(2)
    const ics = buildIcs([{ uid: 'u', date: '2026-12-31', summary, description: '' }], now)
    const lines = ics.split('\r\n')
    for (const line of lines) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    const unfolded = ics.replace(/\r\n /g, '')
    expect(unfolded).toContain('SUMMARY:Zamów receptę: Metformina 500 mg\\; tabletki\\, 2 dziennie\\\\ druga linia\\nż')
  })
})
