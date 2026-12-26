import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useParams } from 'react-router-dom'
import { MedicineCard } from '../components/MedicineCard'
import { useRepository } from '../db/RepositoryContext'
import { todayIso } from '../db/validation'
import { useI18n } from '../i18n/I18nContext'

export function PersonPage() {
  const { personId = '' } = useParams()
  const { db, repo } = useRepository()
  const { t } = useI18n()
  const person = useLiveQuery(() => db.people.get(personId).then((p) => p ?? null), [db, personId])
  const medicines = useLiveQuery(() => repo.listMedicines(personId), [repo, personId])

  if (person === undefined || !medicines) return null
  const today = todayIso()
  if (person === null) return <p>{t('notFound')}</p>
  return (
    <section>
      <Link to="/people">← {t('back')}</Link>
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
      {medicines.length > 0 && <Link to={`/people/${person.id}/list`}>{t('gpListLink')}</Link>}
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
              <MedicineCard medicine={m} today={today} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
