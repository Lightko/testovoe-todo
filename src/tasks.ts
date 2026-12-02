import { isDueDate, localDate, moveDate } from './dates.ts'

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

export function validateTask(input: TaskInput): { title: string; errors: TaskErrors } {
  const title = input.title.trim()
  const errors: TaskErrors = {}
  if (!title) errors.title = 'Введите название задачи.'
  else if (title.length > TITLE_LIMIT) errors.title = `Сократите название до ${TITLE_LIMIT} символов.`
  if (input.dueDate && !isDueDate(input.dueDate)) errors.dueDate = 'Введите корректную дату.'
  return { title, errors }
}

const priorityRank: Record<Priority, number> = { high: 0, normal: 1, low: 2 }

export function matchesTask(task: Task, query: string, filter: Filter) {
  const term = query.trim().toLocaleLowerCase('ru')
  const matchesStatus = filter === 'all' || task.completed === (filter === 'completed')
  return matchesStatus && (!term || task.title.toLocaleLowerCase('ru').includes(term))
}

export function selectTasks(tasks: Task[], query: string, filter: Filter, sort: Sort) {
  return tasks.filter((task) => matchesTask(task, query, filter)).sort((a, b) => {
    const newestFirst = b.createdAt - a.createdAt
    switch (sort) {
      case 'oldest': return -newestFirst
      case 'priority': return priorityRank[a.priority] - priorityRank[b.priority] || newestFirst
      case 'due': return (a.dueDate || '9999-12-32').localeCompare(b.dueDate || '9999-12-32') || newestFirst
      default: return newestFirst
    }
  })
}

export function getTaskView(tasks: Task[], query: string, filter: Filter, sort: Sort, dueDate?: string) {
  const searchResults = selectTasks(tasks, query, 'all', sort)
  const scopedTasks = dueDate === undefined ? searchResults : searchResults.filter((task) => task.dueDate === dueDate)
  const { total, active, completed } = getProgress(scopedTasks)
  const matchingTasks = searchResults.filter((task) => matchesTask(task, '', filter))
  return {
    matchingTasks,
    visibleTasks: dueDate === undefined ? matchingTasks : matchingTasks.filter((task) => task.dueDate === dueDate),
    filterCounts: { all: total, active, completed },
  }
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
  const today = localDate(now)
  return [
    { id: 'example-1', title: 'Собрать идеи для проекта', priority: 'high', dueDate: today, completed: false, createdAt: now.getTime() },
    { id: 'example-2', title: 'Проверить материалы к встрече', priority: 'normal', dueDate: moveDate(today, 1, 'day'), completed: false, createdAt: now.getTime() - 1 },
    { id: 'example-3', title: 'Разобрать заметки', priority: 'low', dueDate: '', completed: false, createdAt: now.getTime() - 2 },
    { id: 'example-4', title: 'Составить план на неделю', priority: 'normal', dueDate: '', completed: true, createdAt: now.getTime() - 3 },
  ]
}
