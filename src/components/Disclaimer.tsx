import { useState } from 'react'
import { useI18n } from '../i18n/I18nContext'

const STORAGE_KEY = 'carer-meds.disclaimer-accepted'

export function Disclaimer() {
  const { t } = useI18n()
  const [accepted, setAccepted] = useState(() => localStorage.getItem(STORAGE_KEY) === '1')
  if (accepted) return null
  return (
    <section className="disclaimer" role="region" aria-labelledby="disclaimer-title">
      <h2 id="disclaimer-title">{t('disclaimerTitle')}</h2>
      <p>{t('disclaimerBody')}</p>
      <p>{t('disclaimerPrivacy')}</p>
      <button
        type="button"
        onClick={() => {
          localStorage.setItem(STORAGE_KEY, '1')
          setAccepted(true)
        }}
      >
        {t('disclaimerAccept')}
      </button>
    </section>
  )
}
