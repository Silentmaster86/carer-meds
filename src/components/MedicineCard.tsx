import { useId } from 'react'
import { Link } from 'react-router-dom'
import { forecast, type StockStatus } from '../db/stock'
import type { Medicine } from '../db/types'
import { useI18n } from '../i18n/I18nContext'
import type { MessageKey } from '../i18n/messages'

const statusKey: Record<StockStatus, MessageKey> = {
  out: 'statusOut',
  reorder: 'statusReorder',
  soon: 'statusSoon',
  ok: 'statusOk',
}

export function MedicineCard({ medicine, today, personName }: { medicine: Medicine; today: string; personName?: string }) {
  const { t, formatNumber, formatDate } = useI18n()
  const titleId = useId()
  const f = forecast(medicine, today)
  const title = [medicine.name, medicine.strength].filter(Boolean).join(' ')
  return (
    <article className="card" aria-labelledby={titleId}>
      <div className="card-head">
        <Link id={titleId} to={`/medicines/${medicine.id}/edit`}>
          <strong>{title}</strong>
        </Link>
        <span className={`badge badge-${f.status}`}>{t(statusKey[f.status])}</span>
      </div>
      {personName && <span>{personName}</span>}
      {medicine.form && <span>{medicine.form}</span>}
      <span>{t('perDay', { units: formatNumber(medicine.unitsPerDay) })}</span>
      {(medicine.doseTimes ?? []).length > 0 && (
        <span>{t('doseTimesAt', { times: (medicine.doseTimes ?? []).join(', ') })}</span>
      )}
      <span>{t('inStock', { units: formatNumber(medicine.stockUnits), date: formatDate(medicine.stockCountedOn) })}</span>
      {f.status !== 'out' && medicine.stockCountedOn < today && (
        <span>{t('unitsLeftToday', { units: formatNumber(f.unitsLeft) })}</span>
      )}
      <span>{t(f.status === 'out' ? 'ranOutOn' : 'runsOutOn', { date: formatDate(f.runsOutOn) })}</span>
      {f.status !== 'out' && <span>{t('reorderBy', { date: formatDate(f.reorderOn) })}</span>}
      <Link
        className="button secondary"
        to={`/medicines/${medicine.id}/collect`}
        aria-label={`${t('recordCollection')}: ${title}`}
      >
        {t('recordCollection')}
      </Link>
    </article>
  )
}
