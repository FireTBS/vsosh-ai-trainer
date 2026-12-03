import type { Attempt, BlockId, Session, Task, Topic, TopicLevel } from '../db/types'

/** Оставшееся время тура в мс. Считается от часов, поэтому работает в фоне и после перезагрузки. */
export function remainingMs(s: Session, now: number = Date.now()): number {
  if (!s.startedAt) return s.plannedMinutes * 60_000
  const end = Date.parse(s.startedAt) + s.plannedMinutes * 60_000
  return Math.max(0, end - now)
}

export function isRunning(s: Session): boolean {
  return !!s.startedAt && !s.endedAt
}

/** 3:05:09 или 05:09 */
export function formatDuration(ms: number): string {
  const total = Math.ceil(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

export function elapsedMinutes(s: Session, now: number = Date.now()): number {
  if (!s.startedAt) return 0
  const end = s.endedAt ? Date.parse(s.endedAt) : now
  return Math.max(0, Math.round((end - Date.parse(s.startedAt)) / 60_000))
}

/**
 * Подбор задач для входной диагностики: по каждому блоку до perBlock задач,
 * разных тем и с разбросом сложности (от лёгких к сложным).
 */
export function pickDiagnosticTasks(tasks: Task[], topics: Topic[], perBlock = 9): Task[] {
  const blockOf = new Map(topics.map((t) => [t.id, t.blockId]))
  const result: Task[] = []
  const taken = new Set<string>()
  for (const block of ['A', 'B', 'C', 'D'] as BlockId[]) {
    const pool = tasks
      .filter((t) => !taken.has(t.id) && t.topicIds.some((id) => blockOf.get(id) === block))
      .sort((a, b) => a.difficulty - b.difficulty)
    const usedTopics = new Set<string>()
    const chosen: Task[] = []
    // сначала по одной задаче на тему, потом добираем остальными
    for (const t of pool) {
      if (chosen.length >= perBlock) break
      if (t.topicIds.some((id) => usedTopics.has(id))) continue
      chosen.push(t)
      t.topicIds.forEach((id) => usedTopics.add(id))
    }
    for (const t of pool) {
      if (chosen.length >= perBlock) break
      if (!chosen.includes(t)) chosen.push(t)
    }
    result.push(...chosen)
    chosen.forEach((t) => taken.add(t.id))
  }
  return result
}

/**
 * Стартовые уровни по результатам диагностики.
 * Решил задачу сложности d → уровень не ниже d, с подсказкой → d − 1, не решил → ничего.
 * Уровень ограничен 0–4. Темы без задач в диагностике не меняются.
 */
export function diagnosticLevels(attempts: Attempt[], tasks: Task[]): Map<string, TopicLevel> {
  const taskById = new Map(tasks.map((t) => [t.id, t]))
  const levels = new Map<string, TopicLevel>()
  for (const a of attempts) {
    const task = taskById.get(a.taskId)
    if (!task) continue
    const candidate = a.result === 'solved' ? task.difficulty : a.result === 'hint' ? task.difficulty - 1 : 0
    const lvl = Math.max(0, Math.min(4, candidate)) as TopicLevel
    for (const id of task.topicIds) levels.set(id, Math.max(levels.get(id) ?? 0, lvl) as TopicLevel)
  }
  return levels
}
