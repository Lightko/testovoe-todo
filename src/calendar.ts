import { civilDate, civilKey } from './dates.ts'
import type { Task } from './tasks.ts'

export function monthDays(selectedDate: string) {
  const first = civilDate(selectedDate)
  first.setUTCDate(1)
  const last = new Date(first)
  last.setUTCMonth(last.getUTCMonth() + 1, 0)
  const offset = (first.getUTCDay() + 6) % 7
  const days = Array.from({ length: last.getUTCDate() }, (_, index) => {
    const date = new Date(first)
    date.setUTCDate(index + 1)
    return civilKey(date)
  })
  return { offset, days }
}

export function countDueDates(tasks: Task[]) {
  const counts = new Map<string, number>()
  for (const { dueDate } of tasks) {
    if (dueDate) counts.set(dueDate, (counts.get(dueDate) ?? 0) + 1)
  }
  return counts
}
