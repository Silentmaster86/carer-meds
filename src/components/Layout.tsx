import { NavLink, Outlet } from 'react-router-dom'
import { useI18n } from '../i18n/I18nContext'
import { languages, type Language } from '../i18n/messages'
import { Disclaimer } from './Disclaimer'

export function Layout() {
  const { t, lang, setLang } = useI18n()
  return (
    <>
      <header className="app-header">
        <NavLink to="/" className="brand">
          {t('appName')}
        </NavLink>
        <nav aria-label="Main">
          <NavLink to="/" end>
            {t('navToday')}
          </NavLink>
          <NavLink to="/people">{t('navPeople')}</NavLink>
          <NavLink to="/calendar">{t('navCalendar')}</NavLink>
          <NavLink to="/about">{t('navAbout')}</NavLink>
        </nav>
        <label className="lang">
          <span className="visually-hidden">{t('language')}</span>
          <select value={lang} onChange={(e) => setLang(e.target.value as Language)}>
            {languages.map((l) => (
              <option key={l} value={l}>
                {l.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
      </header>
      <main>
        <Disclaimer />
        <Outlet />
      </main>
    </>
  )
}
