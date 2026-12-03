// Планировщик (F8) и алгоритм плана на день (раздел 10 ТЗ). Только чистые функции, без базы.
import type { Attempt, ErrorCard, Profile, StageKey, Task, Topic, Weekday } from '../db/types'
import { daysBetween } from './dates'
import { addDays, dueCards } from './leitner'
import { effectiveOlympiadHours } from './load'
import { taskStatus } from './tasks'
import { topicWeight } from './topics'

export type DayKind = 'study' | 'rest' | 'mock' | 'stage'

export interface DaySchedule {
  date: string
  weekday: Weekday
  kind: DayKind
  minutes: number
  /** Нагрузка снижена: до этапа 7 дней или меньше */
  tapered: boolean
  stage?: StageKey
}

export interface ScheduleOptions {
  /** Дата последнего (или уже запланированного) тура */
  lastMockDate: string | null
  mockMinutes: number
}

const TAPER_DAYS = 7
const TAPER_FACTOR = 0.5
const MOCK_EVERY_DAYS = 14
const STEP = 5 // минуты округляем до 5

/** Понедельник недели, в которую входит дата. */
export function weekStart(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const wd = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7
  return addDays(iso, -wd)
}

export function weekdayOf(iso: string): Weekday {
  const [y, m, d] = iso.split('-').map(Number)
  return ((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7) as Weekday
}

/** Дни отдыха с гарантией минимум одного (воскресенье, если пользователь не выбрал ни одного). */
export function restDaysOf(profile: Profile): Weekday[] {
  return profile.restDays.length > 0 ? profile.restDays : [6]
}

function stageOn(profile: Profile, date: string): StageKey | undefined {
  for (const key of ['municipal', 'regional', 'final'] as StageKey[]) {
    const s = profile.stageDates[key]
    if (!s.start) continue
    const end = s.end && s.end >= s.start ? s.end : s.start
    if (date >= s.start && date <= end) return key
  }
}

/** Дней до ближайшего этапа после даты (null, если дат нет). */
export function daysToNextStage(profile: Profile, date: string): number | null {
  let best: number | null = null
  for (const s of Object.values(profile.stageDates)) {
    if (!s.start || s.start < date) continue
    const d = daysBetween(date, s.start)
    if (best === null || d < best) best = d
  }
  return best
}

/** Делит total минут на n частей кратно STEP так, чтобы сумма была ровно total. */
function split(total: number, n: number): number[] {
  if (n <= 0) return []
  const units = Math.round(total / STEP)
  const base = Math.floor(units / n)
  const extra = units - base * n
  return Array.from({ length: n }, (_, i) => (base + (i < extra ? 1 : 0)) * STEP)
}

/**
 * Расписание недели: какие дни учебные, какой день тура, сколько минут на каждый день.
 * Правила F8: дни отдыха, тур раз в две недели и не в день отдыха,
 * сумма = недельный бюджет (уже урезанный лимитом нагрузки), за 7 дней до этапа нагрузка снижается.
 */
export function weekSchedule(profile: Profile, monday: string, opts: ScheduleOptions): DaySchedule[] {
  const rest = new Set(restDaysOf(profile))
  const budget = Math.round(effectiveOlympiadHours(profile) * 60)
  const days: DaySchedule[] = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i)
    const weekday = i as Weekday
    const stage = stageOn(profile, date)
    const toStage = daysToNextStage(profile, date)
    const tapered = !stage && toStage !== null && toStage > 0 && toStage <= TAPER_DAYS
    const kind: DayKind = stage ? 'stage' : rest.has(weekday) ? 'rest' : 'study'
    return { date, weekday, kind, minutes: 0, tapered, stage }
  })

  const study = days.filter((d) => d.kind === 'study')
  if (study.length === 0 || budget === 0) return days

  // тур: если с прошлого прошло 14+ дней, ставим на последний учебный день недели без снижения нагрузки
  const mockCandidates = study.filter((d) => !d.tapered)
  const mockDay = [...mockCandidates].reverse().find(
    (d) => opts.lastMockDate === null || daysBetween(opts.lastMockDate, d.date) >= MOCK_EVERY_DAYS,
  )
  let remaining = budget
  if (mockDay && study.length > 0) {
    mockDay.kind = 'mock'
    mockDay.minutes = Math.min(opts.mockMinutes, budget)
    remaining -= mockDay.minutes
  }

  const others = study.filter((d) => d.kind === 'study')
  split(remaining, others.length).forEach((m, i) => { others[i].minutes = m })
  for (const d of others) if (d.tapered) d.minutes = Math.round((d.minutes * TAPER_FACTOR) / STEP) * STEP
  return days
}

/** Расписание на несколько недель подряд, с переносом даты последнего тура. */
export function scheduleWeeks(profile: Profile, fromMonday: string, weeks: number, opts: ScheduleOptions): DaySchedule[][] {
  const result: DaySchedule[][] = []
  let last = opts.lastMockDate
  for (let w = 0; w < weeks; w++) {
    const week = weekSchedule(profile, addDays(fromMonday, 7 * w), { ...opts, lastMockDate: last })
    const mock = week.find((d) => d.kind === 'mock')
    if (mock) last = mock.date
    result.push(week)
  }
  return result
}

export type DailyItem =
  | { type: 'review'; refId: string; minutes: number }
  | { type: 'task'; refId: string; topicId: string; minutes: number }
  | { type: 'topic'; topicId: string; minutes: number } // по теме нет задач в банке
  | { type: 'mock'; minutes: number }
  | { type: 'rest'; minutes: 0 }

export const REVIEW_MINUTES = 5
const MAX_TASKS = 5

/** Оценка времени на задачу: среднее по своим попыткам такой сложности, иначе 15 + 10 × сложность. */
export function estimateMinutes(difficulty: number, tasks: Task[], attempts: Attempt[]): number {
  const diffOf = new Map(tasks.map((t) => [t.id, t.difficulty]))
  const same = attempts.filter((a) => diffOf.get(a.taskId) === difficulty && a.minutes > 0)
  if (same.length >= 3) return Math.round(same.reduce((s, a) => s + a.minutes, 0) / same.length)
  return 15 + 10 * difficulty
}

/**
 * План на день (раздел 10):
 * 1) все сегодняшние повторения; 2) оставшееся время — по темам с наибольшим весом,
 * не более одной новой темы (уровень 0); 3) задачи сложностью на 1 выше уровня, ещё не решённые;
 * 4) в день тура — тур. В день отдыха — отдых.
 */
export function dailyPlan(input: {
  day: DaySchedule
  topics: Topic[]
  tasks: Task[]
  attempts: Attempt[]
  cards: ErrorCard[]
  daysToStage: number | null
}): DailyItem[] {
  const { day, topics, tasks, attempts, cards, daysToStage } = input
  const items: DailyItem[] = []
  if (day.kind === 'rest' || day.kind === 'stage') return [{ type: 'rest', minutes: 0 }]

  // повторения всегда первыми, даже если они «съедают» часть времени
  for (const c of dueCards(cards, day.date)) items.push({ type: 'review', refId: c.id, minutes: REVIEW_MINUTES })
  if (day.kind === 'mock') return [...items, { type: 'mock', minutes: day.minutes }]

  let left = day.minutes - items.length * REVIEW_MINUTES
  const used = new Set<string>()
  let newTopicTaken = false
  let taskCount = 0
  const ranked = [...topics].filter((t) => t.level < 4).sort((a, b) => topicWeight(b, daysToStage) - topicWeight(a, daysToStage) || a.id.localeCompare(b.id))

  for (const topic of ranked) {
    if (left <= 0 || taskCount >= MAX_TASKS) break
    const isNew = topic.level === 0
    if (isNew && newTopicTaken) continue
    const pool = tasks
      .filter((t) => t.topicIds.includes(topic.id) && !used.has(t.id) && taskStatus(t.id, attempts) !== 'solved')
      .sort((a, b) => Math.abs(a.difficulty - (topic.level + 1)) - Math.abs(b.difficulty - (topic.level + 1)) || a.difficulty - b.difficulty)
    const target = pool.filter((t) => t.difficulty === topic.level + 1)
    const candidates = target.length > 0 ? target : pool.slice(0, 1)
    let addedForTopic = false
    for (const t of candidates) {
      if (left <= 0 || taskCount >= MAX_TASKS) break
      const m = estimateMinutes(t.difficulty, tasks, attempts)
      if (m > left && taskCount > 0) break
      items.push({ type: 'task', refId: t.id, topicId: topic.id, minutes: Math.min(m, left) })
      used.add(t.id)
      left -= m
      taskCount++
      addedForTopic = true
    }
    if (!addedForTopic && pool.length === 0) {
      // задач по теме нет: предлагаем найти/добавить, это тоже часть времени
      const m = Math.min(30, left)
      items.push({ type: 'topic', topicId: topic.id, minutes: m })
      left -= m
      taskCount++
      addedForTopic = true
    }
    if (addedForTopic && isNew) newTopicTaken = true
  }
  return items
}
