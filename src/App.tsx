import { useEffect, useRef, useState } from 'react'
import { ArrowDownWideNarrow, CalendarDays, ChevronDown, CircleAlert, ListChecks, ListTodo, Moon, Plus, Search, Sun, Trash2, Undo2, X } from 'lucide-react'
import { loadTasks, loadTheme, storeValue, TASKS_KEY, THEME_KEY } from './storage'
import { completedTasks, getProgress, localDate, restoreTasks, selectTasks, type Filter, type Sort, type Task, type TaskInput } from './tasks'
import { TaskDialog } from './TaskDialog'
import { TaskList } from './TaskList'
import { TaskCalendar } from './TaskCalendar'

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'active', label: 'Активные' },
  { value: 'completed', label: 'Выполненные' },
]
const sorts: { value: Sort; label: string }[] = [
  { value: 'newest', label: 'Сначала новые' },
  { value: 'oldest', label: 'Сначала старые' },
  { value: 'priority', label: 'По приоритету' },
  { value: 'due', label: 'По сроку' },
]
const headerDate = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })

export function App() {
  const [initial] = useState(() => loadTasks(() => localStorage))
  const [tasks, setTasks] = useState(initial.tasks)
  const [theme, setTheme] = useState(loadTheme)
  const [themeError, setThemeError] = useState(false)
  const [taskError, setTaskError] = useState(initial.unreadable)
  const [taskDamage, setTaskDamage] = useState(initial.damaged)
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('newest')
  const [query, setQuery] = useState('')
  const [editor, setEditor] = useState<{ task: Task | null; initialDueDate: string } | null>(null)
  const [deletion, setDeletion] = useState<{ tasks: Task[]; message: string } | null>(null)
  const [today, setToday] = useState(() => new Date())
  const [view, setView] = useState<'list' | 'calendar'>('list')
  const [selectedDate, setSelectedDate] = useState(() => localDate(new Date()))
  const [announcement, setAnnouncement] = useState('')
  const addButton = useRef<HTMLButtonElement>(null)
  const searchInput = useRef<HTMLInputElement>(null)
  const undoButton = useRef<HTMLButtonElement>(null)
  const dialogOrigin = useRef<HTMLElement | null>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    const interval = window.setInterval(() => setToday(new Date()), 60_000)
    return () => window.clearInterval(interval)
  }, [])

  const progress = getProgress(tasks)
  const matchingTasks = selectTasks(tasks, query, filter, sort)
  const inCalendar = view === 'calendar'
  const visibleTasks = inCalendar ? matchingTasks.filter((task) => task.dueDate === selectedDate) : matchingTasks
  const tasksToClear = completedTasks(tasks, inCalendar ? selectedDate : undefined)
  const filterCounts = { all: progress.total, active: progress.active, completed: progress.completed }

  function updateTasks(next: Task[]) {
    setTasks(next)
    const saved = storeValue(TASKS_KEY, JSON.stringify(next))
    setTaskError(!saved)
    if (saved) setTaskDamage(false)
  }

  function openEditor(task: Task | null) {
    dialogOrigin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setEditor({ task, initialDueDate: task ? task.dueDate : inCalendar ? selectedDate : '' })
  }

  function addTask() {
    openEditor(null)
  }

  function closeEditor() {
    setEditor(null)
    requestAnimationFrame(() => {
      const origin = dialogOrigin.current
      if (origin?.isConnected && origin !== document.body) origin.focus()
      else addButton.current?.focus()
    })
  }

  function saveTask(input: TaskInput) {
    if (inCalendar) {
      if (input.dueDate) setSelectedDate(input.dueDate)
      else setView('list')
    }
    if (editor?.task) {
      const id = editor.task.id
      updateTasks(tasks.map((task) => task.id === id ? { ...task, ...input } : task))
      setAnnouncement('Изменения сохранены.')
    } else {
      const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
      updateTasks([{ ...input, id, completed: false, createdAt: Date.now() }, ...tasks])
      setFilter('all')
      setQuery('')
      setAnnouncement('Задача добавлена.')
    }
    closeEditor()
  }

  function toggleTask(id: string) {
    updateTasks(tasks.map((task) => task.id === id ? { ...task, completed: !task.completed } : task))
    if (filter !== 'all') requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.filter[aria-pressed="true"]')?.focus())
  }

  function deleteTasks(removed: Task[], message: string) {
    const ids = new Set(removed.map((task) => task.id))
    updateTasks(tasks.filter((task) => !ids.has(task.id)))
    setDeletion({ tasks: removed, message })
    requestAnimationFrame(() => undoButton.current?.focus())
  }

  function clearCompleted() {
    const scope = inCalendar ? 'за выбранный день' : 'по всему списку'
    deleteTasks(tasksToClear, `Удалено выполненных задач ${scope}: ${tasksToClear.length}.`)
  }

  function closeDeletion(restore: boolean) {
    if (restore && deletion) {
      updateTasks(restoreTasks(tasks, deletion.tasks))
      setAnnouncement('Удаление отменено.')
    }
    setDeletion(null)
    addButton.current?.focus()
  }

  function changeTheme() {
    const next = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    setThemeError(!storeValue(THEME_KEY, next))
  }

  function clearSearch() {
    setQuery('')
    searchInput.current?.focus()
  }

  return (
    <>
      <header className="topbar">
        <div className="shell topbar-inner">
          <div className="brand"><span className="brand-icon"><ListChecks size={21} /></span><span lang="en">To-Do Calendar</span></div>
          <button className="icon-button theme-button" title={theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'}
            aria-label={theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'} onClick={changeTheme}>
            {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
          </button>
        </div>
      </header>
      <main className="shell main">
        <div className="page-heading">
          <div>
            <time className="current-date" dateTime={localDate(today)}><CalendarDays size={16} /> <span>{headerDate.format(today)}</span></time>
            <h1>Мои задачи</h1>
          </div>
          <button ref={addButton} className="primary-button add-button" onClick={addTask}><Plus size={19} /> Новая задача</button>
        </div>
        {(taskError || taskDamage || themeError) && <div className="storage-warning" role="status">
          <CircleAlert size={18} />
          <div>
            {taskError && <div>Хранилище задач недоступно. Изменения могут пропасть после перезагрузки.</div>}
            {taskDamage && <div>Часть сохранённых данных повреждена. Доступные задачи загружены.</div>}
            {themeError && <div>Тема изменена, но её не удалось сохранить в браузере.</div>}
          </div>
        </div>}
        <div className="workspace">
          <section className="list-panel" aria-label="Список задач">
            <div className="list-controls">
              <div className="list-heading">
                <div className="view-switch" role="group" aria-label="Вид задач">
                  <button type="button" aria-pressed={!inCalendar} onClick={() => setView('list')}><ListTodo size={16} /> Список</button>
                  <button type="button" aria-pressed={inCalendar} onClick={() => setView('calendar')}><CalendarDays size={16} /> Календарь</button>
                </div>
                <div className="search-box">
                  <Search size={17} />
                  <input ref={searchInput} type="search" aria-label="Поиск задач" placeholder="Поиск задач" value={query}
                    onChange={(event) => setQuery(event.target.value)} />
                  {query && <button className="icon-button search-clear" type="button" aria-label="Очистить поле поиска" onClick={clearSearch}><X size={15} /></button>}
                </div>
              </div>
              <div className="toolbar">
                <div className="filters" role="group" aria-label="Статус задач">
                  {filters.map(({ value, label }) => <button key={value} className="filter" aria-pressed={filter === value} onClick={() => setFilter(value)}>
                    {label}<span className="filter-count">{filterCounts[value]}</span>
                  </button>)}
                </div>
                <div className="select-wrap sort">
                  <ArrowDownWideNarrow className="sort-icon" size={16} />
                  <select aria-label="Сортировка задач" value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
                    {sorts.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                  </select>
                  <ChevronDown size={14} />
                </div>
              </div>
            </div>
            {inCalendar && <TaskCalendar selectedDate={selectedDate} today={localDate(today)} tasks={matchingTasks}
              onSelect={setSelectedDate} onAdd={addTask} />}
            <TaskList tasks={visibleTasks} filter={filter} query={query} today={today} calendar={inCalendar} onToggle={toggleTask}
              onDelete={(id) => deleteTasks(tasks.filter((task) => task.id === id), 'Задача удалена.')}
              onEdit={openEditor} onAdd={addTask} onClearSearch={clearSearch} />
            <div className="list-footer">
              <span>{inCalendar ? `Показано за день: ${visibleTasks.length}` : `Показано ${visibleTasks.length} из ${progress.total}`}</span>
              <button className="clear-completed" disabled={tasksToClear.length === 0} onClick={clearCompleted}>
                <Trash2 size={15} /> {inCalendar ? 'Очистить выполненные за день' : 'Очистить все выполненные'}
              </button>
            </div>
          </section>
          <section className="progress-panel" aria-labelledby="progress-heading">
            <h2 id="progress-heading">Прогресс</h2>
            <div className="progress-main"><strong>{progress.percent}<span>%</span></strong><span>выполнено</span></div>
            <progress max={100} value={progress.percent} aria-label="Общий прогресс" />
            <dl className="progress-details">
              <div><dt>Всего задач</dt><dd>{progress.total}</dd></div>
              <div><dt>Активные</dt><dd>{progress.active}</dd></div>
              <div><dt>Выполненные</dt><dd>{progress.completed}</dd></div>
            </dl>
          </section>
        </div>
      </main>
      <div className="sr-only" role="status">{announcement}</div>
      {deletion && <div className="toast">
        <span role="status">{deletion.message}</span>
        <button ref={undoButton} className="undo-button" onClick={() => closeDeletion(true)}><Undo2 size={17} /> Отменить</button>
        <button className="icon-button" aria-label="Закрыть уведомление" onClick={() => closeDeletion(false)}><X size={18} /></button>
      </div>}
      {editor && <TaskDialog task={editor.task} initialDueDate={editor.initialDueDate} onClose={closeEditor} onSave={saveTask} />}
    </>
  )
}
