import type { Attempt, AttemptResult, Task, Topic } from '../db/types'
import { parseCSV } from './csv'
import { weakTopics } from './topics'

export const CSV_COLUMNS = ['source', 'year', 'stage', 'grade', 'topics', 'difficulty', 'url', 'notes'] as const

export const CSV_TEMPLATE =
  CSV_COLUMNS.join(',') +
  '\n' +
  '# topics: id или названия тем через ";" (например a-comb;c-dp). difficulty: 1–5. Эту строку удали.\n'

export type TaskStatus = 'new' | AttemptResult

/** Статус задачи по последней попытке. */
export function taskStatus(taskId: string, attempts: Attempt[]): TaskStatus {
  let last: Attempt | undefined
  for (const a of attempts) if (a.taskId === taskId && (!last || a.date >= last.date)) last = a
  return last ? last.result : 'new'
}

export interface ImportResult {
  tasks: Task[]
  errors: string[]
}

/** Разбирает CSV банка задач. Темы ищутся по id или по названию без учёта регистра. */
export function tasksFromCSV(text: string, topics: Topic[], makeId: () => string): ImportResult {
  const rows = parseCSV(text)
  const errors: string[] = []
  if (rows.length === 0) return { tasks: [], errors: ['Файл пустой'] }
  const header = rows[0].map((h) => h.trim().toLowerCase())
  const col = (name: string) => header.indexOf(name)
  if (col('url') < 0) return { tasks: [], errors: ['В заголовке нет обязательной колонки url'] }

  const byKey = new Map<string, string>()
  for (const t of topics) {
    byKey.set(t.id.toLowerCase(), t.id)
    byKey.set(t.name.toLowerCase(), t.id)
  }

  const tasks: Task[] = []
  rows.slice(1).forEach((r, i) => {
    const line = i + 2
    const get = (name: string) => (col(name) >= 0 ? (r[col(name)] ?? '').trim() : '')
    if (get('source').startsWith('#') || r[0]?.trim().startsWith('#')) return
    const url = get('url')
    if (!/^https?:\/\//i.test(url)) {
      errors.push(`Строка ${line}: нет ссылки http(s)`)
      return
    }
    const topicIds: string[] = []
    for (const raw of get('topics').split(/[;|]/).map((x) => x.trim()).filter(Boolean)) {
      const id = byKey.get(raw.toLowerCase())
      if (id) topicIds.push(id)
      else errors.push(`Строка ${line}: неизвестная тема «${raw}»`)
    }
    const diff = Number(get('difficulty'))
    const year = Number(get('year'))
    const grade = Number(get('grade'))
    tasks.push({
      id: makeId(),
      source: get('source'),
      year: Number.isInteger(year) && year > 0 ? year : null,
      stage: get('stage'),
      grade: Number.isInteger(grade) && grade > 0 ? grade : null,
      topicIds,
      difficulty: (Number.isInteger(diff) && diff >= 1 && diff <= 5 ? diff : 3) as Task['difficulty'],
      url,
      notes: get('notes'),
    })
  })
  return { tasks, errors }
}

export interface TaskFilter {
  query: string
  blockId: string
  topicId: string
  difficulty: number | null
  status: TaskStatus | ''
}

export function filterTasks(tasks: Task[], topics: Topic[], attempts: Attempt[], f: TaskFilter): Task[] {
  const topicBlock = new Map(topics.map((t) => [t.id, t.blockId]))
  const q = f.query.trim().toLowerCase()
  return tasks.filter((t) => {
    if (f.difficulty !== null && t.difficulty !== f.difficulty) return false
    if (f.topicId && !t.topicIds.includes(f.topicId)) return false
    if (f.blockId && !t.topicIds.some((id) => topicBlock.get(id) === f.blockId)) return false
    if (f.status && taskStatus(t.id, attempts) !== f.status) return false
    if (q && !`${t.source} ${t.stage} ${t.year ?? ''} ${t.notes} ${t.url}`.toLowerCase().includes(q)) return false
    return true
  })
}

/**
 * «Случайная задача по слабой теме»: идём по темам от самой слабой,
 * среди нерешённых задач по ним предпочитаем сложность level+1.
 */
export function randomWeakTask(
  tasks: Task[],
  topics: Topic[],
  attempts: Attempt[],
  rnd: () => number = Math.random,
): { task: Task; topic: Topic } | null {
  for (const topic of weakTopics(topics, topics.length)) {
    const pool = tasks.filter((t) => t.topicIds.includes(topic.id) && taskStatus(t.id, attempts) !== 'solved')
    if (pool.length === 0) continue
    const target = pool.filter((t) => t.difficulty === topic.level + 1)
    const from = target.length > 0 ? target : pool
    return { task: from[Math.floor(rnd() * from.length)], topic }
  }
  return null
}
