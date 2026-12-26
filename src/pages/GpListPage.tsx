import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useParams } from 'react-router-dom'
import { useRepository } from '../db/RepositoryContext'
import { todayIso } from '../db/validation'
import { useI18n } from '../i18n/I18nContext'

export function GpListPage() {
  const { personId = '' } = useParams()
  const { db, repo } = useRepository()
  const { t, formatNumber, formatDate } = useI18n()
  const person = useLiveQuery(() => db.people.get(personId).then((p) => p ?? null), [db, personId])
  const medicines = useLiveQuery(() => repo.listMedicines(personId), [repo, personId])

  if (person === undefined || !medicines) return null
  if (person === null) return <p>{t('notFound')}</p>
  return (
    <section>
      <Link className="no-print" to={`/people/${person.id}`}>
        ← {t('back')}
      </Link>
      <h1>{t('gpListTitle', { name: person.name })}</h1>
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
      <p className="hint">{t('gpListIntro', { date: formatDate(todayIso()) })}</p>
      {medicines.length === 0 ? (
        <p className="empty">{t('gpListEmpty')}</p>
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">{t('columnMedicine')}</th>
                  <th scope="col">{t('columnStrength')}</th>
                  <th scope="col">{t('columnForm')}</th>
                  <th scope="col">{t('columnUnitsPerDay')}</th>
                  <th scope="col">{t('columnNotes')}</th>
                </tr>
              </thead>
              <tbody>
                {medicines.map((m) => (
                  <tr key={m.id}>
                    <th scope="row">{m.name}</th>
                    <td data-label={t('columnStrength')}>{m.strength}</td>
                    <td data-label={t('columnForm')}>{m.form}</td>
                    <td data-label={t('columnUnitsPerDay')}>{formatNumber(m.unitsPerDay)}</td>
                    <td data-label={t('columnNotes')}>{m.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="actions no-print">
            <button type="button" onClick={() => window.print()}>
              {t('gpListPrint')}
            </button>
          </div>
        </>
      )}
    </section>
  )
}
