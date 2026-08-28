import { format, formatDistanceToNowStrict, isToday, isYesterday } from 'date-fns'
import { nb } from 'date-fns/locale'

export const formatDuration = (minutes) => {
  const m = Number(minutes)
  if (!m || m <= 0) return '–'
  const h = Math.floor(m / 60), r = m % 60
  return h > 0 ? (r ? `${h}t ${r}m` : `${h}t`) : `${r}m`
}

export const formatPoints = (n) => {
  const v = Number(n) || 0
  return Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',')
}

export const formatSigned = (n) => (n > 0 ? `+${formatPoints(n)}` : formatPoints(n))

export const safeDate = (iso) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

export const formatDay = (iso) => {
  const d = safeDate(iso)
  if (!d) return '–'
  if (isToday(d)) return 'I dag'
  if (isYesterday(d)) return 'I går'
  return format(d, 'd. MMM yyyy', { locale: nb })
}

export const formatDayShort = (iso) => {
  const d = safeDate(iso)
  return d ? format(d, 'd. MMM', { locale: nb }) : '–'
}

export const formatMonth = (key) => {
  const d = safeDate(`${key}-01T12:00:00`)
  if (!d) return key
  const s = format(d, 'MMMM yyyy', { locale: nb })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export const formatAgo = (iso) => {
  const d = safeDate(iso)
  return d ? formatDistanceToNowStrict(d, { addSuffix: true, locale: nb }) : '–'
}

export const WEEKDAYS = ['Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør', 'Søn']

/** Local datetime string (yyyy-MM-ddTHH:mm) for <input type=datetime-local>. */
export const toLocalInput = (iso) => {
  const d = iso ? safeDate(iso) : new Date()
  if (!d) return ''
  const off = d.getTimezoneOffset()
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16)
}
export const fromLocalInput = (s) => (s ? new Date(s).toISOString() : new Date().toISOString())
