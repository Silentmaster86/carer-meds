import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Field } from '../components/Field'
import { errorMessageKey, parseDecimal } from '../components/errorMessage'
import { useFocusFirstError } from '../components/useFocusFirstError'
import { useRepository } from '../db/RepositoryContext'
import { stockOn } from '../db/stock'
import type { CollectionInput, Medicine } from '../db/types'
import { hasErrors, todayIso, validateCollection, type FieldErrors } from '../db/validation'
import { useI18n } from '../i18n/I18nContext'

export function CollectionPage() {
  const { medicineId = '' } = useParams()
  const { db } = useRepository()
  const { t } = useI18n()
  const medicine = useLiveQuery(() => db.medicines.get(medicineId).then((m) => m ?? null), [db, medicineId])

  if (medicine === undefined) return null
  if (medicine === null) return <p>{t('notFound')}</p>
  return <CollectionForm key={medicine.id} medicine={medicine} />
}

function CollectionForm({ medicine }: { medicine: Medicine }) {
  const { repo } = useRepository()
  const { t, lang, formatNumber, formatDate } = useI18n()
  const navigate = useNavigate()
  const today = todayIso()
  const [values, setValues] = useState({ collectedOn: today, units: '' })
  const [errors, setErrors] = useState<FieldErrors<CollectionInput>>({})
  const [saving, setSaving] = useState(false)
  const formRef = useFocusFirstError(errors)
  const collections = useLiveQuery(() => repo.listCollections(medicine.id), [repo, medicine.id])
  const back = `/people/${medicine.personId}`
  const title = [medicine.name, medicine.strength].filter(Boolean).join(' ')

  const input: CollectionInput = { collectedOn: values.collectedOn, units: parseDecimal(values.units, lang) }
  const preview = validateCollection(input, medicine.stockCountedOn, today)
  const before = preview.collectedOn ? undefined : stockOn(medicine, values.collectedOn)
  const err = (key: keyof CollectionInput) => {
    const k = errorMessageKey(errors[key])
    return k ? t(k) : undefined
  }
  const set = (key: keyof typeof values) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (saving) return
    setErrors(preview)
    if (hasErrors(preview)) return
    setSaving(true)
    try {
      await repo.recordCollection(medicine.id, input)
      navigate(back)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <form ref={formRef} onSubmit={onSubmit} noValidate className="form">
        <h1>{t('collectionTitle')}</h1>
        <p>
          <strong>{title}</strong>
        </p>
        <Field
          label={t('collectedOn')}
          type="date"
          min={medicine.stockCountedOn}
          max={today}
          value={values.collectedOn}
          onChange={set('collectedOn')}
          error={err('collectedOn')}
        />
        {before !== undefined && (
          <p className="hint">{t('stockOnDate', { units: formatNumber(before), date: formatDate(values.collectedOn) })}</p>
        )}
        <Field label={t('unitsCollected')} inputMode="decimal" value={values.units} onChange={set('units')} error={err('units')} />
        <p aria-live="polite">
          {before !== undefined && !preview.units && t('collectionPreview', { units: formatNumber(before + input.units) })}
        </p>
        <div className="actions">
          <button type="submit" disabled={saving}>
            {t('save')}
          </button>
          <Link to={back}>{t('cancel')}</Link>
        </div>
      </form>
      <h2>{t('collectionsTitle')}</h2>
      {collections && collections.length === 0 ? (
        <p className="empty">{t('collectionsEmpty')}</p>
      ) : (
        <ul className="history">
          {collections?.map((c) => (
            <li key={c.id}>{t('collectionItem', { date: formatDate(c.collectedOn), units: formatNumber(c.units) })}</li>
          ))}
        </ul>
      )}
    </>
  )
}
