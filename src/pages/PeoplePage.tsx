import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { useRepository } from '../db/RepositoryContext'
import { useI18n } from '../i18n/I18nContext'

export function PeoplePage() {
  const { db, repo } = useRepository()
  const { t } = useI18n()
  const people = useLiveQuery(() => repo.listPeople(), [repo])
  const counts = useLiveQuery(async () => {
    const all = await db.medicines.toArray()
    return all.reduce<Record<string, number>>((acc, m) => ({ ...acc, [m.personId]: (acc[m.personId] ?? 0) + 1 }), {})
  }, [db])

  if (!people) return null
  return (
    <section>
      <div className="section-head">
        <h1>{t('peopleTitle')}</h1>
        <Link className="button" to="/people/new">
          {t('addPerson')}
        </Link>
      </div>
      {people.length === 0 ? (
        <p className="empty">{t('peopleEmpty')}</p>
      ) : (
        <ul className="cards">
          {people.map((p) => (
            <li key={p.id}>
              <Link to={`/people/${p.id}`} className="card">
                <strong>{p.name}</strong>
                <span>{t('medicineCount', { count: counts?.[p.id] ?? 0 })}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
