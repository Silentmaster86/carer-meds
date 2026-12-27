import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MedicineCard } from '../components/MedicineCard'
import { useRepository } from '../db/RepositoryContext'
import { doseId } from '../db/repository'
import { forecast, SOON_DAYS, type StockStatus } from '../db/stock'
import { useToday } from '../db/useToday'
import { todayIso } from '../db/validation'
import { useI18n } from '../i18n/I18nContext'
import type { MessageKey } from '../i18n/messages'

const groups: { key: MessageKey; statuses: StockStatus[] }[] = [
  { key: 'groupAttention', statuses: ['out', 'reorder'] },
  { key: 'groupSoon', statuses: ['soon'] },
  { key: 'groupOk', statuses: ['ok'] },
]

export function TodayPage() {
  const { db, repo } = useRepository()
  const { t } = useI18n()
  const today = useToday()
  const [ticked, setTicked] = useState<Record<string, boolean>>({})
  const data = useLiveQuery(
    async () => ({
      people: await db.people.toArray(),
      medicines: await db.medicines.toArray(),
      doses: await repo.listDosesOn(today),
    }),
    [db, repo, today],
  )

  if (!data) return null
  const names = new Map(data.people.map((p) => [p.id, p.name]))
  const items = data.medicines
    .map((medicine) => ({ medicine, forecast: forecast(medicine, today) }))
    .sort((a, b) => a.forecast.reorderOn.localeCompare(b.forecast.reorderOn) || a.medicine.name.localeCompare(b.medicine.name))
  const taken = new Set(data.doses.map((d) => d.id))
  const doses = data.medicines
    .flatMap((medicine) => (medicine.doseTimes ?? []).map((time) => ({ medicine, time })))
    .sort((a, b) => a.time.localeCompare(b.time) || a.medicine.name.localeCompare(b.medicine.name))

  return (
    <section>
      <h1>{t('todayTitle')}</h1>
      {data.people.length === 0 ? (
        <>
          <p className="empty">{t('todayNoPeople')}</p>
          <Link className="button" to="/people/new">
            {t('addPerson')}
          </Link>
        </>
      ) : items.length === 0 ? (
        <>
          <p className="empty">{t('todayNoMedicines')}</p>
          <Link to="/people">{t('navPeople')}</Link>
        </>
      ) : (
        <>
          {doses.length > 0 && (
            <section aria-labelledby="today-doses">
              <h2 id="today-doses">{t('dosesToday')}</h2>
              <ul className="doses">
                {doses.map(({ medicine, time }) => {
                  const id = doseId(medicine.id, today, time)
                  return (
                    <li key={id}>
                      <label>
                        <input
                          type="checkbox"
                          checked={ticked[id] ?? taken.has(id)}
                          onChange={(e) => {
                            const checked = e.target.checked
                            const date = todayIso()
                            const key = doseId(medicine.id, date, time)
                            setTicked((s) => ({ ...s, [key]: checked }))
                            repo
                              .setDoseTaken(medicine.id, date, time, checked)
                              .catch(() => setTicked((s) => ({ ...s, [key]: !checked })))
                          }}
                        />
                        <time>{time}</time>
                        <span>
                          {[medicine.name, medicine.strength].filter(Boolean).join(' ')}
                          <small>{names.get(medicine.personId)}</small>
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
              <p className="hint">{t('dosesHint')}</p>
            </section>
          )}
          <p className="hint">{t('todayIntro')}</p>
          {groups.map(({ key, statuses }, index) => {
            const group = items.filter((i) => statuses.includes(i.forecast.status))
            if (group.length === 0 && index > 0) return null
            const headingId = `today-${key}`
            return (
              <section key={key} aria-labelledby={headingId}>
                <h2 id={headingId}>{t(key, { days: SOON_DAYS })}</h2>
                {group.length === 0 ? (
                  <p className="empty">{t('todayNothingNow')}</p>
                ) : (
                  <ul className="cards">
                    {group.map(({ medicine }) => (
                      <li key={medicine.id}>
                        <MedicineCard medicine={medicine} today={today} personName={names.get(medicine.personId)} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )
          })}
        </>
      )}
    </section>
  )
}
