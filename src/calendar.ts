import { isDueDate, localDate, type Task } from './tasks.ts'

export function calendarDate(key: string) {
  return new Date(`${key}T12:00:00`)
}

export function monthDays(selectedDate: string) {
  const first = calendarDate(selectedDate)
  first.setDate(1)
  const last = new Date(first)
  last.setMonth(last.getMonth() + 1, 0)
  const offset = (first.getDay() + 6) % 7
  const days = Array.from({ length: last.getDate() }, (_, index) => {
    const date = new Date(first)
    date.setDate(index + 1)
    return localDate(date)
  })
  return { offset, days }
}

export function moveDate(selectedDate: string, amount: number, unit: 'day' | 'month') {
  const date = calendarDate(selectedDate)
  if (unit === 'month') date.setMonth(date.getMonth() + amount, 1)
  else date.setDate(date.getDate() + amount)
  const moved = localDate(date)
  return isDueDate(moved) ? moved : selectedDate
}

export function countDueDates(tasks: Task[]) {
  const counts = new Map<string, number>()
  for (const { dueDate } of tasks) {
    if (dueDate) counts.set(dueDate, (counts.get(dueDate) ?? 0) + 1)
  }
  return counts
}
