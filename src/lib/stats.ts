// Статистика и оценка готовности (F9, раздел 10). Только чистые функции.
import type { Attempt, BlockId, ErrorCard, Session, Task, Topic } from '../db/types'
import { addDays, overdueCards } from './leitner'

export function accuracyByBlock(attempts: Attempt[], tasks: Task[], topics: Topic[]): Record<BlockId, { solved: number; total: number }> {
  const res: Record<BlockId, { solved: number; total: number }> = { A: { solved: 0, total: 0 }, B: { solved: 0, total: 0 }, C: { solved: 0, total: 0 }, D: { solved: 0, total: 0 } }
  const taskById = new Map(tasks.map((t) => [t.id, t]))
  const blockOf = new Map(topics.map((t) => [t.id, t.blockId]))
  for (const a of attempts) {
    const task = taskById.get(a.taskId)
    if (!task) continue
    const blocks = new Set(task.topicIds.map((id) => blockOf.get(id)).filter(Boolean) as BlockId[])
    for (const b of blocks) {
      res[b].total++
      if (a.result === 'solved') res[b].solved++
    }
  }
  return res
}

export function averageMinutes(attempts: Attempt[]): number | null {
  const xs = attempts.filter((a) => a.minutes > 0)
  return xs.length ? Math.round(xs.reduce((s, a) => s + a.minutes, 0) / xs.length) : null
}

/** Серия дней подряд с занятиями, заканчивающаяся сегодня или вчера (сегодня ещё можно успеть). */
export function streak(activeDates: string[], today: string): number {
  const set = new Set(activeDates)
  let day = set.has(today) ? today : addDays(today, -1)
  let n = 0
  while (set.has(day)) { n++; day = addDays(day, -1) }
  return n
}

/** Дней с заходом за последние 7 дней (метрика «не менее 5 дней в неделю»). */
export function activeDaysLastWeek(activeDates: string[], today: string): number {
  const from = addDays(today, -6)
  return new Set(activeDates.filter((d) => d >= from && d <= today)).size
}

export function mockTrend(sessions: Session[]): { date: string; score: number }[] {
  return sessions
    .filter((s) => s.type === 'mock' && s.resultsSaved && s.totalScore !== null && s.startedAt)
    .map((s) => ({ date: s.startedAt!.slice(0, 10), score: s.totalScore! }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

export type Readiness = 'низкая' | 'средняя' | 'высокая'

/**
 * Относительная оценка готовности: средний уровень тем, взвешенный по приоритету (0…1),
 * минус штраф за просроченные повторения (до 0,15), плюс-минус тренд туров (±0,05).
 * Без процентов и без прогноза проходного балла.
 */
export function readiness(topics: Topic[], cards: ErrorCard[], sessions: Session[], today: string): { level: Readiness; score: number } {
  const wsum = topics.reduce((s, t) => s + t.priority, 0)
  const base = wsum ? topics.reduce((s, t) => s + t.priority * (t.level / 4), 0) / wsum : 0
  const overdueShare = cards.length ? overdueCards(cards, today).length / cards.length : 0
  const trend = mockTrend(sessions)
  let trendBonus = 0
  if (trend.length >= 2) {
    const last = trend[trend.length - 1].score
    const prev = trend[trend.length - 2].score
    trendBonus = last > prev ? 0.05 : last < prev ? -0.05 : 0
  }
  const score = Math.max(0, Math.min(1, base - 0.15 * overdueShare + trendBonus))
  return { score, level: score < 0.4 ? 'низкая' : score < 0.7 ? 'средняя' : 'высокая' }
}
