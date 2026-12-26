import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Field } from '../components/Field'
import { useFocusFirstError } from '../components/useFocusFirstError'
import { errorMessageKey } from '../components/errorMessage'
import { useRepository } from '../db/RepositoryContext'
import type { Person, PersonInput } from '../db/types'
import { hasErrors, validatePerson, type FieldErrors } from '../db/validation'
import { useI18n } from '../i18n/I18nContext'

export function PersonFormPage() {
  const { personId } = useParams()
  const { db } = useRepository()
  const { t } = useI18n()
  const person = useLiveQuery(() => (personId ? db.people.get(personId).then((p) => p ?? null) : null), [db, personId])

  if (personId && person === undefined) return null
  if (personId && person === null) return <p>{t('notFound')}</p>
  return <PersonForm key={person?.id ?? 'new'} person={person ?? undefined} />
}

function PersonForm({ person }: { person?: Person }) {
  const { repo } = useRepository()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [values, setValues] = useState<PersonInput>({
    name: person?.name ?? '',
    gpSurgery: person?.gpSurgery ?? '',
    pharmacy: person?.pharmacy ?? '',
  })
  const [errors, setErrors] = useState<FieldErrors<PersonInput>>({})
  const formRef = useFocusFirstError(errors)
  const set = (key: keyof PersonInput) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }))
  const err = (key: keyof PersonInput) => {
    const k = errorMessageKey(errors[key])
    return k ? t(k) : undefined
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const input = { name: values.name.trim(), gpSurgery: values.gpSurgery.trim(), pharmacy: values.pharmacy.trim() }
    const found = validatePerson(input)
    setErrors(found)
    if (hasErrors(found)) return
    if (person) {
      await repo.updatePerson(person.id, input)
      navigate(`/people/${person.id}`)
    } else {
      const created = await repo.addPerson(input)
      navigate(`/people/${created.id}`)
    }
  }

  async function onDelete() {
    if (!person || !window.confirm(t('deletePersonConfirm', { name: person.name }))) return
    await repo.deletePerson(person.id)
    navigate('/people')
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="form">
      <h1>{person ? t('editPerson') : t('addPerson')}</h1>
      <Field label={t('personName')} value={values.name} onChange={set('name')} error={err('name')} autoComplete="off" />
      <Field label={`${t('gpSurgery')} (${t('optional')})`} value={values.gpSurgery} onChange={set('gpSurgery')} />
      <Field label={`${t('pharmacy')} (${t('optional')})`} value={values.pharmacy} onChange={set('pharmacy')} />
      <div className="actions">
        <button type="submit">{t('save')}</button>
        <Link to={person ? `/people/${person.id}` : '/people'}>{t('cancel')}</Link>
        {person && (
          <button type="button" className="danger" onClick={onDelete}>
            {t('delete')}
          </button>
        )}
      </div>
    </form>
  )
}
