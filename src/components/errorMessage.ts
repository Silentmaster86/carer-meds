import type { Language, MessageKey } from '../i18n/messages'

const keys: Record<string, MessageKey> = {
  required: 'errorRequired',
  positive: 'errorPositive',
  notNegative: 'errorNotNegative',
  leadDays: 'errorLeadDays',
  date: 'errorDate',
  future: 'errorFuture',
  beforeCount: 'errorBeforeCount',
  times: 'errorTimes',
}

export const errorMessageKey = (code: string | undefined): MessageKey | undefined => (code ? keys[code] : undefined)

const englishGrouping = /^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/

export function parseDecimal(value: string, lang: Language): number {
  const trimmed = value.trim()
  if (trimmed === '') return Number.NaN
  if (lang === 'en' && englishGrouping.test(trimmed)) return Number(trimmed.replaceAll(',', ''))
  return Number(trimmed.replace(',', '.'))
}
