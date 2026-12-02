export function localDate(date: Date) {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// A stored deadline is a calendar date. Keep its arithmetic and formatting in the same time zone.
export function civilDate(key: string) {
  return new Date(`${key}T00:00:00Z`)
}

export function civilKey(date: Date) {
  return date.toISOString().slice(0, 10)
}

export function civilFormat(options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('ru-RU', { ...options, timeZone: 'UTC' })
}

export function isDueDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '0001-01-01') return false
  const parsed = civilDate(value)
  return Number.isFinite(parsed.getTime()) && civilKey(parsed) === value
}

export function moveDate(selectedDate: string, amount: number, unit: 'day' | 'month') {
  const date = civilDate(selectedDate)
  if (unit === 'month') date.setUTCMonth(date.getUTCMonth() + amount, 1)
  else date.setUTCDate(date.getUTCDate() + amount)
  const moved = civilKey(date)
  return isDueDate(moved) ? moved : selectedDate
}
