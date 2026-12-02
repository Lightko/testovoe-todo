import { exampleTasks, priorities, validateTask, type Task } from './tasks.ts'

export const TASKS_KEY = 'spisok-del.tasks.v1'
export const THEME_KEY = 'spisok-del.theme'
export type Theme = 'light' | 'dark'
type TaskStorage = Pick<Storage, 'getItem' | 'setItem'>

function isTask(value: unknown): value is Task {
  if (!value || typeof value !== 'object') return false
  const task = value as Partial<Task>
  if (typeof task.id !== 'string' || !task.id.trim() || typeof task.title !== 'string' ||
      typeof task.completed !== 'boolean' || typeof task.createdAt !== 'number' ||
      !Number.isFinite(task.createdAt) || typeof task.dueDate !== 'string' ||
      typeof task.priority !== 'string' || !Object.hasOwn(priorities, task.priority)) return false
  return Object.keys(validateTask(task as Task).errors).length === 0
}

export function loadTasks(getStorage: () => TaskStorage) {
  try {
    const raw = getStorage().getItem(TASKS_KEY)
    if (raw === null) return { tasks: exampleTasks(), damaged: false, unreadable: false }
    const values: unknown = JSON.parse(raw)
    if (!Array.isArray(values)) return { tasks: [], damaged: true, unreadable: false }
    const ids = new Set<string>()
    const tasks = values.filter((value): value is Task => {
      if (!isTask(value) || ids.has(value.id)) return false
      ids.add(value.id)
      return true
    })
    return { tasks, damaged: tasks.length !== values.length, unreadable: false }
  } catch (error) {
    return { tasks: [], damaged: error instanceof SyntaxError, unreadable: !(error instanceof SyntaxError) }
  }
}

export function loadTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    // The system preference is available even when storage is blocked.
  }
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function storeValue(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}
