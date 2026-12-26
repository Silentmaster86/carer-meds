import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { languages, messages, type Language, type MessageKey } from './messages'

const STORAGE_KEY = 'carer-meds.language'

interface I18nValue {
  lang: Language
  setLang: (lang: Language) => void
  t: (key: MessageKey, vars?: Record<string, string | number>) => string
  formatNumber: (value: number) => string
  formatDate: (iso: string) => string
  formatMonth: (iso: string) => string
}

const I18nContext = createContext<I18nValue | null>(null)

export function detectLanguage(stored: string | null, browser: readonly string[]): Language {
  if (stored && (languages as readonly string[]).includes(stored)) return stored as Language
  for (const tag of browser) {
    const base = tag.toLowerCase().split('-')[0]
    if ((languages as readonly string[]).includes(base)) return base as Language
  }
  return 'en'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() =>
    detectLanguage(localStorage.getItem(STORAGE_KEY), navigator.languages ?? [navigator.language]),
  )

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next: Language) => {
    localStorage.setItem(STORAGE_KEY, next)
    setLangState(next)
  }, [])

  const value = useMemo<I18nValue>(() => {
    const locale = lang === 'pl' ? 'pl-PL' : 'en-GB'
    return {
      lang,
      setLang,
      t: (key, vars) =>
        messages[lang][key].replace(/\{(\w+)\}/g, (match, name: string) => String(vars?.[name] ?? match)),
      formatNumber: (n) => new Intl.NumberFormat(locale, { maximumFractionDigits: 6 }).format(n),
      formatDate: (iso) =>
        new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
          new Date(`${iso}T00:00:00Z`),
        ),
      formatMonth: (iso) =>
        new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`)),
    }
  }, [lang, setLang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n must be used inside I18nProvider')
  return value
}
