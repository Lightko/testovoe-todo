import { CalendarDays, Check, CircleCheck, ListTodo, Pencil, Search, Trash2 } from 'lucide-react'
import { localDate, priorities, type Filter, type Task } from './tasks'

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' })
const fullDateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long' })
const emptyStates = {
  all: ['Задач пока нет', 'Добавьте задачу, чтобы начать планировать.'],
  active: ['Активных задач нет', 'Здесь появятся задачи, которые ещё предстоит выполнить.'],
  completed: ['Выполненных задач нет', 'Отметьте задачу выполненной, и она появится здесь.'],
}

export function TaskList({ tasks, filter, query, today, calendar, onToggle, onDelete, onEdit, onAdd, onClearSearch }: {
  tasks: Task[]
  filter: Filter
  query: string
  today: Date
  calendar: boolean
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  onEdit: (task: Task) => void
  onAdd: () => void
  onClearSearch: () => void
}) {
  const date = localDate(today)
  const nextDay = new Date(today)
  nextDay.setDate(today.getDate() + 1)
  const tomorrow = localDate(nextDay)
  const searching = Boolean(query.trim())
  const [heading, detail] = searching
    ? ['Совпадений нет', 'Измените запрос или выберите другой фильтр.']
    : calendar && filter === 'all'
      ? ['На эту дату задач нет', 'Задачи без срока доступны в режиме «Список».']
      : emptyStates[filter]
  const EmptyIcon = searching ? Search : filter === 'completed' ? CircleCheck : ListTodo

  if (!tasks.length) {
    return (
      <div className="empty-state">
        <span className="empty-icon"><EmptyIcon size={23} /></span>
        <h3>{heading}</h3>
        <p>{detail}</p>
        {searching && <button className="secondary-button" onClick={onClearSearch}>Очистить поиск</button>}
        {!searching && !calendar && filter === 'all' && <button className="secondary-button" onClick={onAdd}>Добавить задачу</button>}
      </div>
    )
  }

  return (
    <ul className="task-list" aria-label="Задачи">
      {tasks.map((task) => {
        const localDue = new Date(`${task.dueDate}T12:00:00`)
        const dueLabel = task.dueDate === date ? 'Сегодня' : task.dueDate === tomorrow ? 'Завтра' : task.dueDate && dateFormat.format(localDue)
        const overdue = Boolean(task.dueDate && task.dueDate < date && !task.completed)
        return (
          <li key={task.id} className={`task-row${task.completed ? ' is-completed' : ''}`}>
            <label className="task-check">
              <input type="checkbox" checked={task.completed} onChange={() => onToggle(task.id)} aria-label={`Выполнена: ${task.title}`} />
              <span><Check size={14} strokeWidth={2.5} /></span>
            </label>
            <div className="task-text">
              <span className="task-title">{task.title}</span>
              <div className="task-meta">
                <span className={`priority priority-${task.priority}`}><i aria-hidden="true" />{priorities[task.priority]}</span>
                {task.dueDate ? <time dateTime={task.dueDate} title={fullDateFormat.format(localDue)} className={overdue ? 'overdue' : undefined}>
                  <CalendarDays size={14} />{overdue ? `Просрочено · ${dueLabel}` : dueLabel}
                </time> : <span>Без срока</span>}
              </div>
            </div>
            <div className="row-actions">
              <button className="icon-button" title="Редактировать" aria-label={`Редактировать: ${task.title}`} onClick={() => onEdit(task)}><Pencil size={17} /></button>
              <button className="icon-button danger" title="Удалить" aria-label={`Удалить: ${task.title}`} onClick={() => onDelete(task.id)}><Trash2 size={17} /></button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
