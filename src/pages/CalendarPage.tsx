import { useLiveQuery } from 'dexie-react-hooks'
import { useRepository } from '../db/RepositoryContext'
import { upcomingEntries, type CalendarEntry } from '../db/calendar'
import { buildIcs } from '../db/ics'
import { todayIso } from '../db/validation'
import { useI18n } from '../i18n/I18nContext'

const titleOf = (e: CalendarEntry) => [e.medicine.name, e.medicine.strength].filter(Boolean).join(' ')

function download(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function CalendarPage() {
  const { db } = useRepository()
  const { t, formatDate, formatMonth } = useI18n()
  const data = useLiveQuery(async () => ({ people: await db.people.toArray(), medicines: await db.medicines.toArray() }), [db])

  if (!data) return null
  const today = todayIso()
  const names = new Map(data.people.map((p) => [p.id, p.name]))
  const entries = upcomingEntries(data.medicines, today)
  const months = new Map<string, CalendarEntry[]>()
  for (const e of entries) months.set(e.date.slice(0, 7), [...(months.get(e.date.slice(0, 7)) ?? []), e])

  const reorders = entries.filter((e) => e.kind === 'reorder')

  function exportIcs() {
    const events = reorders.map((e) => ({
        uid: `${e.medicine.id}-reorder@carer-meds`,
        date: e.date,
        summary: t('icsSummary', { medicine: titleOf(e), person: names.get(e.medicine.personId) ?? '' }),
        description: t('icsDescription', { date: formatDate(e.runsOutOn) }),
      }))
    download('carer-meds-reminders.ics', buildIcs(events))
  }

  return (
    <section>
      <h1>{t('calendarTitle')}</h1>
      {entries.length === 0 ? (
        <p className="empty">{t('calendarEmpty')}</p>
      ) : (
        <>
          <p className="hint">{t('calendarIntro')}</p>
          {reorders.length > 0 && (
            <>
              <div className="actions">
                <button type="button" onClick={exportIcs}>
                  {t('downloadIcs')}
                </button>
              </div>
              <p className="hint">{t('downloadIcsHint')}</p>
            </>
          )}
          {[...months].map(([month, list]) => (
            <section key={month} aria-labelledby={`month-${month}`}>
              <h2 id={`month-${month}`}>{formatMonth(`${month}-01`)}</h2>
              <ul className="agenda">
                {list.map((e) => (
                  <li key={`${e.medicine.id}-${e.kind}`}>
                    <time dateTime={e.date}>{formatDate(e.date)}</time>
                    <div>
                      {t(e.kind === 'reorder' ? 'calendarReorder' : 'calendarRunsOut', { medicine: titleOf(e) })}
                      <span>{names.get(e.medicine.personId)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </section>
  )
}
