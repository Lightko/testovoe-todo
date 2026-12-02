import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { completedTasks, getProgress, getTaskView, restoreTasks, selectTasks, TITLE_LIMIT, validateTask } from '../src/tasks.ts'
import { civilDate, civilFormat, isDueDate, localDate, moveDate } from '../src/dates.ts'
import { loadTasks } from '../src/storage.ts'
import { countDueDates, monthDays } from '../src/calendar.ts'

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

test('выбранная дата и поиск ограничивают счётчики статусов, метки календаря учитывают фильтр', () => {
  const completed = { ...tasks[2], id: '4', completed: true }
  const otherDay = { ...tasks[2], id: '5', dueDate: '2027-01-09' }
  const unrelated = { ...tasks[2], id: '6', title: 'Прочитать письма' }
  const all = [...tasks, completed, otherDay, unrelated]
  const selectedDate = '2027-01-07'

  const active = getTaskView(all, 'купить', 'active', 'newest', selectedDate)
  assert.deepEqual(active.filterCounts, { all: 2, active: 1, completed: 1 })
  assert.deepEqual(ids(active.visibleTasks), ['3'])
  assert.deepEqual(countDueDates(active.matchingTasks), new Map([[selectedDate, 1], ['2027-01-09', 1]]))
  const done = getTaskView(all, 'купить', 'completed', 'newest', selectedDate)
  assert.deepEqual(done.filterCounts, active.filterCounts)
  assert.deepEqual(ids(done.visibleTasks), ['4'])
  assert.deepEqual(countDueDates(done.matchingTasks), new Map([[selectedDate, 1]]))
  assert.deepEqual(getTaskView(all, 'купить', 'all', 'newest').filterCounts, { all: 4, active: 3, completed: 1 })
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

test('даты задач не смещаются в крайних часовых поясах, текущий день остаётся локальным', () => {
  const dates = JSON.stringify(new URL('../src/dates.ts', import.meta.url).href)
  const calendar = JSON.stringify(new URL('../src/calendar.ts', import.meta.url).href)
  const run = `
    import { civilDate, civilFormat, localDate, moveDate } from ${dates};
    import { monthDays } from ${calendar};
    const now = localDate(new Date('2027-01-01T11:30:00Z'));
    const format = civilFormat({ year: 'numeric', month: '2-digit', day: '2-digit' });
    const next = moveDate('2011-12-29', 1, 'day');
    console.log(JSON.stringify([now, format.format(civilDate('2011-12-30')), next, monthDays(next).days.length]));
  `
  for (const [zone, current] of [['Pacific/Kiritimati', '2027-01-02'], ['Etc/GMT+12', '2026-12-31'], ['Pacific/Apia', '2027-01-02']]) {
    const result = execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', '--input-type=module', '-e', run], {
      env: { ...process.env, TZ: zone },
      encoding: 'utf8',
    })
    assert.deepEqual(JSON.parse(result), [current, '30.12.2011', '2011-12-30', 31], zone)
  }
  assert.equal(civilFormat({ day: 'numeric' }).format(civilDate('2027-01-01')), '1')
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
