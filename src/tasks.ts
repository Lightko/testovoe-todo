export const TITLE_LIMIT = 120
export const priorities = {
  high: 'Высокий',
  normal: 'Обычный',
  low: 'Низкий',
} as const

export type Priority = keyof typeof priorities
export type Filter = 'all' | 'active' | 'completed'
export type Sort = 'newest' | 'oldest' | 'priority' | 'due'

export interface TaskInput {
  title: string
  priority: Priority
  dueDate: string
}

export interface Task extends TaskInput {
  id: string
  completed: boolean
  createdAt: number
}

export type TaskErrors = Partial<Record<'title' | 'dueDate', string>>

export function localDate(date: Date) {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isDueDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '0001-01-01') return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export function validateTask(input: TaskInput): { title: string; errors: TaskErrors } {
  const title = input.title.trim()
  const errors: TaskErrors = {}
  if (!title) errors.title = 'Введите название задачи.'
  else if (title.length > TITLE_LIMIT) errors.title = `Сократите название до ${TITLE_LIMIT} символов.`
  if (input.dueDate && !isDueDate(input.dueDate)) errors.dueDate = 'Введите корректную дату.'
  return { title, errors }
}

const priorityRank: Record<Priority, number> = { high: 0, normal: 1, low: 2 }

export function selectTasks(tasks: Task[], query: string, filter: Filter, sort: Sort) {
  const term = query.trim().toLocaleLowerCase('ru')
  return tasks.filter((task) => {
    const matchesStatus = filter === 'all' || task.completed === (filter === 'completed')
    return matchesStatus && task.title.toLocaleLowerCase('ru').includes(term)
  }).sort((a, b) => {
    const newestFirst = b.createdAt - a.createdAt
    switch (sort) {
      case 'oldest': return -newestFirst
      case 'priority': return priorityRank[a.priority] - priorityRank[b.priority] || newestFirst
      case 'due': return (a.dueDate || '9999-12-32').localeCompare(b.dueDate || '9999-12-32') || newestFirst
      default: return newestFirst
    }
  })
}

export function getProgress(tasks: Task[]) {
  const completed = tasks.filter((task) => task.completed).length
  const total = tasks.length
  return { total, completed, active: total - completed, percent: total ? Math.round(completed / total * 100) : 0 }
}

export function completedTasks(tasks: Task[], dueDate?: string) {
  return tasks.filter((task) => task.completed && (dueDate === undefined || task.dueDate === dueDate))
}

export function restoreTasks(tasks: Task[], removed: Task[]) {
  const ids = new Set(tasks.map((task) => task.id))
  return [...tasks, ...removed.filter((task) => !ids.has(task.id))]
}

export function exampleTasks(now = new Date()): Task[] {
  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  return [
    { id: 'example-1', title: 'Собрать идеи для проекта', priority: 'high', dueDate: localDate(now), completed: false, createdAt: now.getTime() },
    { id: 'example-2', title: 'Проверить материалы к встрече', priority: 'normal', dueDate: localDate(tomorrow), completed: false, createdAt: now.getTime() - 1 },
    { id: 'example-3', title: 'Разобрать заметки', priority: 'low', dueDate: '', completed: false, createdAt: now.getTime() - 2 },
    { id: 'example-4', title: 'Составить план на неделю', priority: 'normal', dueDate: '', completed: true, createdAt: now.getTime() - 3 },
  ]
}
