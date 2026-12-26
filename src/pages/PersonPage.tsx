import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useParams } from 'react-router-dom'
import { useRepository } from '../db/RepositoryContext'
import { useI18n } from '../i18n/I18nContext'

export function PersonPage() {
  const { personId = '' } = useParams()
  const { db, repo } = useRepository()
  const { t, formatNumber, formatDate } = useI18n()
  const person = useLiveQuery(() => db.people.get(personId).then((p) => p ?? null), [db, personId])
  const medicines = useLiveQuery(() => repo.listMedicines(personId), [repo, personId])

  if (person === undefined || !medicines) return null
  if (person === null) return <p>{t('notFound')}</p>
  return (
    <section>
      <Link to="/">← {t('back')}</Link>
      <div className="section-head">
        <h1>{person.name}</h1>
        <Link to={`/people/${person.id}/edit`}>{t('edit')}</Link>
      </div>
      {(person.gpSurgery || person.pharmacy) && (
        <dl className="meta">
          {person.gpSurgery && (
            <>
              <dt>{t('gpSurgery')}</dt>
              <dd>{person.gpSurgery}</dd>
            </>
          )}
          {person.pharmacy && (
            <>
              <dt>{t('pharmacy')}</dt>
              <dd>{person.pharmacy}</dd>
            </>
          )}
        </dl>
      )}
      <div className="section-head">
        <h2>{t('medicinesTitle')}</h2>
        <Link className="button" to={`/people/${person.id}/medicines/new`}>
          {t('addMedicine')}
        </Link>
      </div>
      {medicines.length === 0 ? (
        <p className="empty">{t('medicinesEmpty')}</p>
      ) : (
        <ul className="cards">
          {medicines.map((m) => (
            <li key={m.id}>
              <Link to={`/medicines/${m.id}/edit`} className="card">
                <strong>{[m.name, m.strength].filter(Boolean).join(' ')}</strong>
                {m.form && <span>{m.form}</span>}
                <span>{t('perDay', { units: formatNumber(m.unitsPerDay) })}</span>
                <span>
                  {t('inStock', { units: formatNumber(m.stockUnits), date: formatDate(m.stockCountedOn) })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
