import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { MedicineCard } from '../components/MedicineCard'
import { useRepository } from '../db/RepositoryContext'
import { forecast, SOON_DAYS, type StockStatus } from '../db/stock'
import { todayIso } from '../db/validation'
import { useI18n } from '../i18n/I18nContext'
import type { MessageKey } from '../i18n/messages'

const groups: { key: MessageKey; statuses: StockStatus[] }[] = [
  { key: 'groupAttention', statuses: ['out', 'reorder'] },
  { key: 'groupSoon', statuses: ['soon'] },
  { key: 'groupOk', statuses: ['ok'] },
]

export function TodayPage() {
  const { db } = useRepository()
  const { t } = useI18n()
  const data = useLiveQuery(async () => ({ people: await db.people.toArray(), medicines: await db.medicines.toArray() }), [db])

  if (!data) return null
  const today = todayIso()
  const names = new Map(data.people.map((p) => [p.id, p.name]))
  const items = data.medicines
    .map((medicine) => ({ medicine, forecast: forecast(medicine, today) }))
    .sort((a, b) => a.forecast.reorderOn.localeCompare(b.forecast.reorderOn) || a.medicine.name.localeCompare(b.medicine.name))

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
