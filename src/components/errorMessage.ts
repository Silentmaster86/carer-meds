import type { MessageKey } from '../i18n/messages'

const keys: Record<string, MessageKey> = {
  required: 'errorRequired',
  positive: 'errorPositive',
  notNegative: 'errorNotNegative',
  leadDays: 'errorLeadDays',
  date: 'errorDate',
  future: 'errorFuture',
}

export const errorMessageKey = (code: string | undefined): MessageKey | undefined => (code ? keys[code] : undefined)

export const parseDecimal = (value: string): number => (value.trim() === '' ? Number.NaN : Number(value.replace(',', '.')))
