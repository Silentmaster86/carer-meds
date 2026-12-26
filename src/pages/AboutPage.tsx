import { useI18n } from '../i18n/I18nContext'

export function AboutPage() {
  const { t } = useI18n()
  return (
    <section className="prose">
      <h1>{t('aboutTitle')}</h1>
      <p>{t('aboutWhat')}</p>
      <p>{t('aboutNot')}</p>
      <p>{t('aboutPrivacy')}</p>
    </section>
  )
}
