import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Field } from '../components/Field'
import { useFocusFirstError } from '../components/useFocusFirstError'
import { errorMessageKey, parseDecimal } from '../components/errorMessage'
import { useRepository } from '../db/RepositoryContext'
import type { Medicine, MedicineInput } from '../db/types'
import { hasErrors, todayIso, validateMedicine, type FieldErrors } from '../db/validation'
import { useI18n } from '../i18n/I18nContext'

export function MedicineFormPage() {
  const { personId, medicineId } = useParams()
  const { db } = useRepository()
  const { t } = useI18n()
  const medicine = useLiveQuery(
    () => (medicineId ? db.medicines.get(medicineId).then((m) => m ?? null) : null),
    [db, medicineId],
  )
  const ownerId = medicine?.personId ?? personId
  const person = useLiveQuery(
    () => (ownerId ? db.people.get(ownerId).then((p) => p ?? null) : null),
    [db, ownerId],
  )

  if (medicine === undefined || person === undefined) return null
  if ((medicineId && !medicine) || !person) return <p>{t('notFound')}</p>
  return <MedicineForm key={medicine?.id ?? 'new'} personId={person.id} medicine={medicine ?? undefined} />
}

type FormValues = Record<'name' | 'strength' | 'form' | 'unitsPerDay' | 'stockUnits' | 'stockCountedOn' | 'reorderLeadDays' | 'notes', string>

function MedicineForm({ personId, medicine }: { personId: string; medicine?: Medicine }) {
  const { repo } = useRepository()
  const { t, lang } = useI18n()
  const navigate = useNavigate()
  const [values, setValues] = useState<FormValues>({
    name: medicine?.name ?? '',
    strength: medicine?.strength ?? '',
    form: medicine?.form ?? '',
    unitsPerDay: medicine ? String(medicine.unitsPerDay) : '',
    stockUnits: medicine ? String(medicine.stockUnits) : '',
    stockCountedOn: medicine?.stockCountedOn ?? todayIso(),
    reorderLeadDays: String(medicine?.reorderLeadDays ?? 7),
    notes: medicine?.notes ?? '',
  })
  const [times, setTimes] = useState<string[]>(medicine?.doseTimes ?? [])
  const [errors, setErrors] = useState<FieldErrors<MedicineInput>>({})
  const formRef = useFocusFirstError(errors)
  const set = (key: keyof FormValues) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }))
  const err = (key: keyof MedicineInput) => {
    const k = errorMessageKey(errors[key])
    return k ? t(k) : undefined
  }
  const back = `/people/${personId}`

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const input: MedicineInput = {
      name: values.name.trim(),
      strength: values.strength.trim(),
      form: values.form.trim(),
      unitsPerDay: parseDecimal(values.unitsPerDay, lang),
      stockUnits: parseDecimal(values.stockUnits, lang),
      stockCountedOn: values.stockCountedOn,
      reorderLeadDays: parseDecimal(values.reorderLeadDays, lang),
      notes: values.notes.trim(),
      doseTimes: [...times].sort(),
    }
    const found = validateMedicine(input)
    setErrors(found)
    if (hasErrors(found)) return
    if (medicine) await repo.updateMedicine(medicine.id, input)
    else await repo.addMedicine(personId, input)
    navigate(back)
  }

  async function onDelete() {
    if (!medicine || !window.confirm(t('deleteMedicineConfirm', { name: medicine.name }))) return
    await repo.deleteMedicine(medicine.id)
    navigate(back)
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="form">
      <h1>{medicine ? t('editMedicine') : t('addMedicine')}</h1>
      <Field label={t('medicineName')} value={values.name} onChange={set('name')} error={err('name')} autoComplete="off" />
      <Field label={`${t('strength')} (${t('optional')})`} hint={t('strengthHint')} value={values.strength} onChange={set('strength')} />
      <Field label={`${t('form')} (${t('optional')})`} hint={t('formHint')} value={values.form} onChange={set('form')} />
      <Field
        label={t('unitsPerDay')}
        hint={t('unitsPerDayHint')}
        inputMode="decimal"
        value={values.unitsPerDay}
        onChange={set('unitsPerDay')}
        error={err('unitsPerDay')}
      />
      <Field label={t('stockUnits')} inputMode="decimal" value={values.stockUnits} onChange={set('stockUnits')} error={err('stockUnits')} />
      <Field
        label={t('stockCountedOn')}
        type="date"
        max={todayIso()}
        value={values.stockCountedOn}
        onChange={set('stockCountedOn')}
        error={err('stockCountedOn')}
      />
      <Field
        label={t('reorderLeadDays')}
        inputMode="numeric"
        value={values.reorderLeadDays}
        onChange={set('reorderLeadDays')}
        error={err('reorderLeadDays')}
      />
      <fieldset className="field">
        <legend>
          {t('doseTimes')} ({t('optional')})
        </legend>
        <p className="hint">{t('doseTimesHint')}</p>
        {times.map((time, i) => (
          <div className="time-row" key={i}>
            <input
              type="time"
              aria-label={t('doseTimeN', { n: i + 1 })}
              aria-invalid={errors.doseTimes ? true : undefined}
              value={time}
              onChange={(e) => setTimes((list) => list.map((x, j) => (j === i ? e.target.value : x)))}
            />
            <button
              type="button"
              className="secondary"
              aria-label={t('removeDoseTime', { time })}
              onClick={() => setTimes((list) => list.filter((_, j) => j !== i))}
            >
              {t('remove')}
            </button>
          </div>
        ))}
        {err('doseTimes') && <p className="error">{err('doseTimes')}</p>}
        <button
          type="button"
          className="secondary add-time"
          onClick={() => setTimes((list) => [...list, ['08:00', '13:00', '18:00', '22:00'].find((x) => !list.includes(x)) ?? '12:00'])}
        >
          {t('addDoseTime')}
        </button>
      </fieldset>
      <Field label={`${t('notes')} (${t('optional')})`} value={values.notes} onChange={set('notes')} />
      <div className="actions">
        <button type="submit">{t('save')}</button>
        <Link to={back}>{t('cancel')}</Link>
        {medicine && (
          <button type="button" className="danger" onClick={onDelete}>
            {t('delete')}
          </button>
        )}
      </div>
    </form>
  )
}
