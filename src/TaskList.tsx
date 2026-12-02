import { CalendarDays, Check, CircleCheck, ListTodo, Pencil, Search, Trash2 } from 'lucide-react'
import { civilDate, civilFormat, moveDate } from './dates'
import { priorities, type Filter, type Task } from './tasks'

const dateFormat = civilFormat({ day: 'numeric', month: 'short' })
const fullDateFormat = civilFormat({ dateStyle: 'long' })
const emptyStates = {
  all: ['Задач пока нет', 'Добавьте задачу, чтобы начать планировать.'],
  active: ['Активных задач нет', 'Здесь появятся задачи, которые ещё предстоит выполнить.'],
  completed: ['Выполненных задач нет', 'Отметьте задачу выполненной, и она появится здесь.'],
}
const calendarEmptyStates = {
  all: ['На выбранную дату задач нет', 'Выберите другой день или добавьте задачу на эту дату.'],
  active: ['На выбранную дату нет активных задач', 'Чтобы увидеть все задачи за день, выберите фильтр «Все».'],
  completed: ['На выбранную дату нет выполненных задач', 'Отметьте любую задачу за этот день выполненной.'],
}

export function TaskList({ tasks, filter, query, today, calendar, onToggle, onDelete, onEdit, onClearSearch }: {
  tasks: Task[]
  filter: Filter
  query: string
  today: string
  calendar: boolean
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  onEdit: (task: Task) => void
  onClearSearch: () => void
}) {
  const tomorrow = moveDate(today, 1, 'day')
  const searching = Boolean(query.trim())
  const searchEmpty = calendar
    ? ['На выбранную дату нет совпадений', 'Измените запрос, фильтр или дату.']
    : ['Совпадений нет', 'Измените запрос или выберите другой фильтр.']
  const [heading, detail] = searching
    ? searchEmpty
    : (calendar ? calendarEmptyStates : emptyStates)[filter]
  const EmptyIcon = searching ? Search : filter === 'completed' ? CircleCheck : ListTodo

  if (!tasks.length) {
    return (
      <div className="empty-state">
        <span className="empty-icon"><EmptyIcon size={23} /></span>
        <h3>{heading}</h3>
        <p>{detail}</p>
        {searching && <button className="secondary-button" onClick={onClearSearch}>Очистить поиск</button>}
      </div>
    )
  }

  return (
    <ul className="task-list" aria-label="Задачи">
      {tasks.map((task) => {
        const due = task.dueDate ? civilDate(task.dueDate) : null
        const dueLabel = task.dueDate === today ? 'Сегодня' : task.dueDate === tomorrow ? 'Завтра' : due && dateFormat.format(due)
        const overdue = Boolean(task.dueDate && task.dueDate < today && !task.completed)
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
                {due ? <time dateTime={task.dueDate} title={fullDateFormat.format(due)} className={overdue ? 'overdue' : undefined}>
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
