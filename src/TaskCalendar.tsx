import { useRef, type KeyboardEvent } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { calendarDate, countDueDates, monthDays, moveDate } from './calendar'
import type { Task } from './tasks'

const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const monthFormat = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' })
const dayFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' })
const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'full' })
const arrowSteps: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

export function TaskCalendar({ selectedDate, today, tasks, onSelect, onAdd }: {
  selectedDate: string
  today: string
  tasks: Task[]
  onSelect: (date: string) => void
  onAdd: () => void
}) {
  const dates = useRef<HTMLDivElement>(null)
  const date = calendarDate(selectedDate)
  const { days, offset } = monthDays(selectedDate)
  const counts = countDueDates(tasks)

  function navigateDays(event: KeyboardEvent<HTMLDivElement>) {
    const step = arrowSteps[event.key]
    if (step === undefined) return
    event.preventDefault()
    const next = moveDate(selectedDate, step, 'day')
    onSelect(next)
    requestAnimationFrame(() => dates.current?.querySelector<HTMLButtonElement>(`[data-date="${next}"]`)?.focus())
  }

  return (
    <section className="calendar" aria-label="Календарь сроков">
      <div className="calendar-toolbar">
        <h2 id="calendar-month" aria-live="polite">{monthFormat.format(date)}</h2>
        <div className="calendar-nav">
          <button className="secondary-button" onClick={() => onSelect(today)}>Сегодня</button>
          <button className="icon-button" aria-label="Предыдущий месяц" onClick={() => onSelect(moveDate(selectedDate, -1, 'month'))}><ChevronLeft size={20} /></button>
          <button className="icon-button" aria-label="Следующий месяц" onClick={() => onSelect(moveDate(selectedDate, 1, 'month'))}><ChevronRight size={20} /></button>
        </div>
      </div>
      <div className="calendar-grid calendar-weekdays" aria-hidden="true">
        {weekdays.map((day) => <span key={day}>{day}</span>)}
      </div>
      <div ref={dates} className="calendar-grid" role="group" aria-labelledby="calendar-month" onKeyDown={navigateDays}>
        {days.map((day, index) => {
          const count = counts.get(day) ?? 0
          return <button key={day} type="button" className="calendar-day"
            style={index === 0 ? { gridColumnStart: offset + 1 } : undefined}
            data-date={day} aria-current={day === today ? 'date' : undefined} aria-pressed={day === selectedDate}
            aria-label={`${dateFormat.format(calendarDate(day))}, задач: ${count}`} tabIndex={day === selectedDate ? 0 : -1}
            onClick={() => onSelect(day)}>
            <span>{index + 1}</span>
            {count > 0 && <span className="day-count" aria-hidden="true">{count}</span>}
          </button>
        })}
      </div>
      <div className="calendar-selection">
        <h3>Задачи на {dayFormat.format(date)}</h3>
        <button type="button" className="secondary-button" onClick={onAdd}><Plus size={16} /> Добавить на дату</button>
      </div>
    </section>
  )
}
