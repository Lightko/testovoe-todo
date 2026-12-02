import { test } from 'node:test'
import assert from 'node:assert/strict'
import { completedTasks, getProgress, isDueDate, localDate, restoreTasks, selectTasks, TITLE_LIMIT, validateTask } from '../src/tasks.ts'
import { loadTasks } from '../src/storage.ts'
import { countDueDates, monthDays, moveDate } from '../src/calendar.ts'

const input = { title: 'Новая задача', priority: 'normal', dueDate: '' }
const tasks = [
  { ...input, id: '1', title: 'Купить молоко', completed: false, createdAt: 10 },
  { ...input, id: '2', title: 'Собрать план', priority: 'high', completed: true, dueDate: '2027-01-16', createdAt: 20 },
  { ...input, id: '3', title: 'Купить кофе', priority: 'low', completed: false, dueDate: '2027-01-07', createdAt: 30 },
]
const ids = (values) => values.map((task) => task.id)

test('название очищается от внешних пробелов, пустые и длинные значения отклоняются', () => {
  assert.equal(validateTask({ ...input, title: '  План  ' }).title, 'План')
  assert.ok(validateTask({ ...input, title: '  ' }).errors.title)
  assert.ok(validateTask({ ...input, title: 'А'.repeat(TITLE_LIMIT + 1) }).errors.title)
  assert.deepEqual(validateTask({ ...input, title: 'А'.repeat(TITLE_LIMIT) }).errors, {})
})

test('дата проверяется по календарю и форматируется в локальном часовом поясе', () => {
  assert.equal(isDueDate('2024-02-29'), true)
  assert.equal(isDueDate('2025-02-29'), false)
  assert.equal(isDueDate('2027-04-31'), false)
  assert.equal(isDueDate('0000-12-31'), false)
  assert.equal(localDate(new Date(2027, 0, 3, 23)), '2027-01-03')
  assert.ok(validateTask({ ...input, dueDate: '2027-00-01' }).errors.dueDate)
})

test('фильтр и поиск работают совместно и без учёта регистра', () => {
  assert.deepEqual(ids(selectTasks(tasks, ' КУПИТЬ ', 'active', 'newest')), ['3', '1'])
  assert.deepEqual(ids(selectTasks(tasks, 'КУПИТЬ', 'completed', 'newest')), [])
  assert.deepEqual(ids(selectTasks(tasks, '', 'completed', 'oldest')), ['2'])
})

test('все сортировки сохраняют исходный список, задачи без срока идут в конце', () => {
  assert.deepEqual(ids(selectTasks(tasks, '', 'all', 'oldest')), ['1', '2', '3'])
  assert.deepEqual(ids(selectTasks(tasks, '', 'all', 'newest')), ['3', '2', '1'])
  assert.deepEqual(ids(selectTasks(tasks, '', 'all', 'priority')), ['2', '1', '3'])
  assert.deepEqual(ids(selectTasks(tasks, '', 'all', 'due')), ['3', '2', '1'])
  assert.deepEqual(ids(tasks), ['1', '2', '3'])
})

test('прогресс вычисляется по всем задачам и обрабатывает пустой список', () => {
  assert.deepEqual(getProgress(tasks), { total: 3, completed: 1, active: 2, percent: 33 })
  assert.deepEqual(getProgress([]), { total: 0, completed: 0, active: 0, percent: 0 })
})

test('отмена восстанавливает удалённые задачи без перезаписи текущих', () => {
  const edited = { ...tasks[2], title: 'Купить чай' }
  const restored = restoreTasks([edited], tasks)
  assert.deepEqual(ids(restored), ['3', '1', '2'])
  assert.equal(restored[0].title, 'Купить чай')
})

test('хранилище отличает первый запуск, пустой список и повреждённые записи', () => {
  const read = (value) => loadTasks(() => ({ getItem: () => value, setItem() {} }))
  assert.equal(read(null).tasks.length, 4)
  assert.deepEqual(read('[]'), { tasks: [], damaged: false, unreadable: false })
  assert.deepEqual(read('{'), { tasks: [], damaged: true, unreadable: false })
  const mixed = read(JSON.stringify([tasks[0], tasks[0], { ...tasks[1], priority: 'unknown' }]))
  assert.deepEqual(mixed, { tasks: [tasks[0]], damaged: true, unreadable: false })
})

test('ошибка доступа к LocalStorage представлена как состояние интерфейса', () => {
  const result = loadTasks(() => { throw new Error('Storage unavailable') })
  assert.deepEqual(result, { tasks: [], damaged: false, unreadable: true })
})

test('календарь начинается с понедельника и учитывает високосный февраль', () => {
  const february = monthDays('2024-02-21')
  assert.equal(february.offset, 3)
  assert.equal(february.days.length, 29)
  assert.equal(february.days.at(-1), '2024-02-29')
  assert.equal(monthDays('2027-02-01').offset, 0)
})

test('навигация по календарю проходит границу месяца и года', () => {
  assert.equal(moveDate('2024-02-28', 1, 'day'), '2024-02-29')
  assert.equal(moveDate('2026-12-31', 1, 'day'), '2027-01-01')
  assert.equal(moveDate('2026-12-31', 1, 'month'), '2027-01-01')
  assert.equal(moveDate('0001-01-01', -1, 'day'), '0001-01-01')
})

test('календарь считает задачи по срокам и пропускает задачи без даты', () => {
  const counts = countDueDates([...tasks, { ...tasks[2], id: '4' }])
  assert.deepEqual([...counts], [['2027-01-16', 1], ['2027-01-07', 2]])
})

test('очистка за день затрагивает только выполненные задачи с выбранным сроком', () => {
  const withCompleted = [
    tasks[0],
    tasks[1],
    tasks[2],
    { ...tasks[0], id: '4', completed: true },
    { ...tasks[2], id: '5', completed: true },
  ]
  assert.deepEqual(ids(completedTasks(withCompleted, '2027-01-07')), ['5'])
  assert.deepEqual(ids(completedTasks(withCompleted, '2027-01-08')), [])
  assert.deepEqual(ids(completedTasks(withCompleted)), ['2', '4', '5'])
})
