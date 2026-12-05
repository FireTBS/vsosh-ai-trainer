// Расчёты для ЕГЭ: первичный и тестовый балл, точность по номерам, слабые номера, задание на сегодня.
import { EGE, type EgeSubjectId } from '../data/ege'
import type { EgeMock, EgePractice } from '../db/types'

export const maxPrimary = (s: EgeSubjectId) => EGE[s].tasks.reduce((a, t) => a + t.max, 0)

export function primaryScore(s: EgeSubjectId, scores: Record<number, number>): number {
  return EGE[s].tasks.reduce((a, t) => a + Math.max(0, Math.min(t.max, Number(scores[t.n]) || 0)), 0)
}

/** Тестовый балл по шкале. exact = false, если точки нет в шкале и балл получен интерполяцией. */
export function testScore(s: EgeSubjectId, primary: number): { score: number; exact: boolean } {
  const scale = EGE[s].scale
  if (scale[primary] !== undefined) return { score: scale[primary], exact: true }
  const keys = Object.keys(scale).map(Number).sort((a, b) => a - b)
  const lo = [...keys].reverse().find((k) => k < primary) ?? 0
  const hi = keys.find((k) => k > primary) ?? keys[keys.length - 1]
  if (hi === lo) return { score: scale[lo], exact: false }
  const v = scale[lo] + ((scale[hi] - scale[lo]) * (primary - lo)) / (hi - lo)
  return { score: Math.round(v), exact: false }
}

/** Сколько первичных баллов нужно для тестового балла (минимум по шкале). */
export function primaryFor(s: EgeSubjectId, target: number): number | null {
  for (let p = 0; p <= maxPrimary(s); p++) if (testScore(s, p).score >= target) return p
  return null
}

export interface TaskStat {
  n: number
  title: string
  /** доля верного 0..1 или null, если данных нет */
  rate: number | null
  /** сколько раз встречался (задач в отработке + пробников) */
  seen: number
}

/**
 * Точность по номерам: пробники (баллы/максимум) + отработка (верно/всего).
 * Свежие данные важнее: берём последние 5 пробников и отработку за 30 дней.
 */
export function taskStats(s: EgeSubjectId, mocks: EgeMock[], practice: EgePractice[], today: string): TaskStat[] {
  const recent = mocks.filter((m) => m.subject === s).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
  const since = shift(today, -30)
  const pr = practice.filter((p) => p.subject === s && p.date >= since)
  return EGE[s].tasks.map((t) => {
    let got = 0
    let max = 0
    let seen = 0
    for (const m of recent) {
      if (m.scores[t.n] === undefined) continue
      got += Math.min(t.max, m.scores[t.n]) / t.max
      max += 1
      seen += 1
    }
    for (const p of pr) {
      if (p.task !== t.n || p.total <= 0) continue
      got += p.correct
      max += p.total
      seen += p.total
    }
    return { n: t.n, title: t.title, rate: max ? got / max : null, seen }
  })
}

/** Слабые номера: сначала с низкой точностью, при равенстве — дороже по баллам. Без данных — в конце. */
export function weakTasks(s: EgeSubjectId, stats: TaskStat[], k = 3): TaskStat[] {
  const max = (n: number) => EGE[s].tasks[n - 1].max
  return [...stats]
    .filter((x) => x.rate === null || x.rate < 0.9)
    .sort((a, b) => {
      if (a.rate === null && b.rate === null) return a.n - b.n
      if (a.rate === null) return 1
      if (b.rate === null) return -1
      return a.rate - b.rate || max(b.n) - max(a.n)
    })
    .slice(0, k)
}

export interface EgeToday {
  subject: EgeSubjectId
  task: number | null
  title: string
  minutes: number
  reason: string
}

/**
 * Задание на сегодня по каждому предмету.
 * Нет пробника — сначала пробник (без него непонятно, что слабое).
 * Иначе — самый слабый номер, по которому ещё не занимался сегодня.
 */
export function egeToday(mocks: EgeMock[], practice: EgePractice[], today: string): EgeToday[] {
  return (Object.keys(EGE) as EgeSubjectId[]).map((s) => {
    if (!mocks.some((m) => m.subject === s)) {
      return { subject: s, task: null, title: 'Пробник целиком', minutes: EGE[s].minutes, reason: 'Нет ни одного пробника: без него не видно слабых номеров' }
    }
    const doneToday = new Set(practice.filter((p) => p.subject === s && p.date === today).map((p) => p.task))
    const weak = weakTasks(s, taskStats(s, mocks, practice, today), 30).filter((w) => !doneToday.has(w.n))
    const w = weak[0]
    if (!w) return { subject: s, task: null, title: 'Все номера сегодня пройдены', minutes: 0, reason: 'Можно решить ещё один пробник' }
    const minutes = EGE[s].tasks[w.n - 1].max >= 2 ? 40 : 25
    const reason = w.rate === null ? 'Ещё нет данных по этому номеру' : `Точность ${Math.round(w.rate * 100)}%`
    return { subject: s, task: w.n, title: `№${w.n}. ${w.title}`, minutes, reason }
  })
}

export function daysUntil(today: string, date: string | null): number | null {
  if (!date) return null
  return Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000)
}

function shift(date: string, days: number): string {
  const d = new Date(date + 'T00:00:00')
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}
