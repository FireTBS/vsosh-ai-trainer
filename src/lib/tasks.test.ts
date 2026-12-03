import { describe, expect, it } from 'vitest'
import { seedTopics } from '../data/topics'
import type { Attempt } from '../db/types'
import { parseCSV, toCSV } from './csv'
import { filterTasks, randomWeakTask, taskStatus, tasksFromCSV } from './tasks'

const topics = seedTopics()
let n = 0
const id = () => `t${++n}`

describe('CSV', () => {
  it('разбирает кавычки, запятые внутри и точку с запятой', () => {
    expect(parseCSV('a,b\n"x, y","say ""hi"""\n')).toEqual([['a', 'b'], ['x, y', 'say "hi"']])
    expect(parseCSV('a;b\r\n1;2')).toEqual([['a', 'b'], ['1', '2']])
  })
  it('toCSV и parseCSV обратимы', () => {
    const rows = [['a', 'b,c'], ['"q"', '']]
    expect(parseCSV(toCSV(rows))).toEqual(rows)
  })
})

describe('импорт банка задач', () => {
  it('импортирует 100 строк быстрее 2 секунд и сопоставляет темы', () => {
    const lines = ['source,year,stage,grade,topics,difficulty,url,notes']
    for (let i = 0; i < 100; i++) {
      lines.push(`Тест,2025,региональный,11,"a-comb;Динамическое программирование",${(i % 5) + 1},https://example.com/${i},заметка ${i}`)
    }
    const t0 = performance.now()
    const r = tasksFromCSV(lines.join('\n'), topics, id)
    expect(performance.now() - t0).toBeLessThan(2000)
    expect(r.errors).toEqual([])
    expect(r.tasks).toHaveLength(100)
    expect(r.tasks[0].topicIds).toEqual(['a-comb', 'c-dp'])
    expect(r.tasks[0].year).toBe(2025)
  })
  it('сообщает об ошибках, но не теряет хорошие строки', () => {
    const r = tasksFromCSV('url,topics\nnot-a-url,\nhttps://x.ru,нет такой темы\n', topics, id)
    expect(r.tasks).toHaveLength(1)
    expect(r.errors).toHaveLength(2)
  })
  it('пропускает строку-комментарий из шаблона', () => {
    const r = tasksFromCSV('source,url\n# комментарий,\n', topics, id)
    expect(r.tasks).toEqual([])
    expect(r.errors).toEqual([])
  })
})

describe('статус, фильтры, случайная задача', () => {
  const tasks = tasksFromCSV(
    'source,topics,difficulty,url\nA,d-linreg,1,https://a.ru\nB,d-linreg,3,https://b.ru\nC,a-logic,1,https://c.ru',
    topics,
    id,
  ).tasks
  const attempts: Attempt[] = [
    { id: '1', taskId: tasks[0].id, date: '2026-12-01', result: 'failed', minutes: 20, errorType: null, note: '' },
    { id: '2', taskId: tasks[0].id, date: '2026-12-02', result: 'solved', minutes: 15, errorType: null, note: '' },
  ]
  it('статус по последней попытке', () => {
    expect(taskStatus(tasks[0].id, attempts)).toBe('solved')
    expect(taskStatus(tasks[1].id, attempts)).toBe('new')
  })
  it('фильтрует по блоку, статусу и поиску', () => {
    const base = { query: '', blockId: '', topicId: '', difficulty: null, status: '' as const }
    expect(filterTasks(tasks, topics, attempts, { ...base, blockId: 'D' })).toHaveLength(2)
    expect(filterTasks(tasks, topics, attempts, { ...base, status: 'new' })).toHaveLength(2)
    expect(filterTasks(tasks, topics, attempts, { ...base, query: 'c.ru' })).toHaveLength(1)
  })
  it('случайная задача берётся по слабой теме и не из решённых', () => {
    const r = randomWeakTask(tasks, topics, attempts, () => 0)
    expect(r?.topic.id).toBe('d-linreg')
    expect(r?.task.id).toBe(tasks[1].id)
  })
})
