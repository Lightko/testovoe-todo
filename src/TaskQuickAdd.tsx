import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { civilDate, civilFormat } from './dates'
import { TITLE_LIMIT, validateTask, type TaskInput } from './tasks'

const dateFormat = civilFormat({ day: 'numeric', month: 'long' })

export function TaskQuickAdd({ dueDate, onSave }: { dueDate: string; onSave: (input: TaskInput) => void }) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) field.current?.focus()
  }, [open])

  function close() {
    setOpen(false)
    setTitle('')
    setError('')
    requestAnimationFrame(() => trigger.current?.focus())
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = { title, dueDate, priority: 'normal' } as const
    const result = validateTask(input)
    const message = result.errors.title ?? result.errors.dueDate
    if (message) {
      setError(message)
      field.current?.focus()
      return
    }
    onSave({ ...input, title: result.title })
    close()
  }

  return <div className="quick-add">
    {open ? (
      <form className="quick-form" aria-label="Быстрое добавление задачи" noValidate onSubmit={submit}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            close()
          }
        }}>
        <div className="field">
          <input ref={field} value={title} onChange={(event) => {
            setTitle(event.target.value.slice(0, TITLE_LIMIT + 1))
            setError('')
          }} placeholder="Что нужно сделать?" aria-label="Название новой задачи" required
            aria-invalid={Boolean(error)} aria-describedby={error ? 'quick-error' : dueDate ? 'quick-due' : undefined} />
          {error && <span className="field-error" id="quick-error" role="alert">{error}</span>}
        </div>
        {dueDate && <time id="quick-due" dateTime={dueDate}>Срок: {dateFormat.format(civilDate(dueDate))}</time>}
        <div className="quick-actions">
          <button type="button" className="secondary-button" onClick={close}>Отмена</button>
          <button type="submit" className="primary-button">Добавить</button>
        </div>
      </form>
    ) : (
      <button type="button" ref={trigger} className="quick-trigger" onClick={() => setOpen(true)}>
        <Plus size={19} /> Добавить задачу
      </button>
    )}
  </div>
}
