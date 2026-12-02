import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ChevronDown, X } from 'lucide-react'
import { priorities, TITLE_LIMIT, validateTask, type Priority, type Task, type TaskErrors, type TaskInput } from './tasks'

export function TaskDialog({ task, initialDueDate, onClose, onSave }: {
  task: Task | null
  initialDueDate: string
  onClose: () => void
  onSave: (input: TaskInput) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleField = useRef<HTMLInputElement>(null)
  const dateField = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState(task?.title ?? '')
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'normal')
  const [errors, setErrors] = useState<TaskErrors>({})

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    titleField.current?.focus()
    return () => element?.close()
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const dueDate = dateField.current?.value ?? ''
    const result = validateTask({ title, priority, dueDate })
    const nextErrors = { ...result.errors }
    if (dateField.current?.validity.badInput) nextErrors.dueDate = 'Введите корректную дату.'
    setErrors(nextErrors)
    if (nextErrors.title) titleField.current?.focus()
    else if (nextErrors.dueDate) dateField.current?.focus()
    else onSave({ title: result.title, priority, dueDate })
  }

  return (
    <dialog ref={dialog} className="task-dialog" aria-labelledby="dialog-title" onCancel={(event) => {
      event.preventDefault()
      onClose()
    }}>
      <form onSubmit={submit} noValidate>
        <div className="dialog-heading">
          <h2 id="dialog-title">{task ? 'Редактировать задачу' : 'Новая задача'}</h2>
          <button type="button" className="icon-button" aria-label="Закрыть" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="field">
          <label htmlFor="task-title">Название</label>
          <input id="task-title" ref={titleField} value={title} onChange={(event) => setTitle(event.target.value.slice(0, TITLE_LIMIT + 1))}
            placeholder="Что нужно сделать?" required aria-invalid={Boolean(errors.title)} aria-describedby="title-feedback" />
          <div className="field-detail" id="title-feedback">
            <span role={errors.title ? 'alert' : undefined}>{errors.title}</span><span>{title.trim().length} / {TITLE_LIMIT}</span>
          </div>
        </div>
        <div className="dialog-fields">
          <div className="field">
            <label htmlFor="task-priority">Приоритет</label>
            <div className="select-wrap">
              <select id="task-priority" value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
                {Object.entries(priorities).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <ChevronDown size={16} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="task-due">Срок <span>· по желанию</span></label>
            <input id="task-due" ref={dateField} type="date" defaultValue={initialDueDate}
              min="0001-01-01" max="9999-12-31" aria-invalid={Boolean(errors.dueDate)} aria-describedby={errors.dueDate ? 'date-error' : undefined} />
            {errors.dueDate && <span className="field-error" id="date-error" role="alert">{errors.dueDate}</span>}
          </div>
        </div>
        <div className="dialog-actions">
          <button type="button" className="secondary-button" onClick={onClose}>Отмена</button>
          <button type="submit" className="primary-button">{task ? 'Сохранить' : 'Добавить задачу'}</button>
        </div>
      </form>
    </dialog>
  )
}
