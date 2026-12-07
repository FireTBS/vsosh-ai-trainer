// Учёт времени: сколько минут сегодня на олимпиады и ЕГЭ, цель дня, серия дней.
import type { Settings, TimeEntry, TimeTrack } from '../db/types'
import { DEFAULT_DAILY_GOALS } from '../db/defaults'

export const TRACK_NAMES: Record<TimeTrack, string> = { olymp: 'Олимпиады', ege: 'ЕГЭ' }

export const goalsOf = (s: Settings | undefined) => s?.dailyGoals ?? DEFAULT_DAILY_GOALS

/** Минуты записи; у идущего таймера — до текущего момента. */
export function entryMinutes(e: TimeEntry, now: number = Date.now()): number {
  if (e.endedAt !== null) return e.minutes
  return Math.max(0, Math.floor((now - Date.parse(e.startedAt)) / 60_000))
}

export function minutesOn(entries: TimeEntry[], date: string, track: TimeTrack, now?: number): number {
  return entries.filter((e) => e.date === date && e.track === track).reduce((a, e) => a + entryMinutes(e, now), 0)
}

export interface DayProgress {
  date: string
  olymp: number
  ege: number
  done: boolean
}

/** Прогресс по дням: done = обе цели дня выполнены. */
export function dayProgress(entries: TimeEntry[], dates: string[], goals: { olymp: number; ege: number }, now?: number): DayProgress[] {
  return dates.map((date) => {
    const olymp = minutesOn(entries, date, 'olymp', now)
    const ege = minutesOn(entries, date, 'ege', now)
    return { date, olymp, ege, done: olymp >= goals.olymp && ege >= goals.ege }
  })
}

/** Серия: сколько дней подряд обе цели выполнены (сегодня засчитывается, только если уже выполнено). */
export function goalStreak(entries: TimeEntry[], today: string, goals: { olymp: number; ege: number }, now?: number): number {
  let n = 0
  let d = today
  for (let i = 0; i < 400; i++) {
    const [p] = dayProgress(entries, [d], goals, now)
    if (p.done) n++
    else if (d !== today) break
    d = shift(d, -1)
  }
  return n
}

export const fmtMin = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} ч ${m % 60 ? `${m % 60} мин` : ''}`.trim() : `${m} мин`)

export function lastDays(today: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => shift(today, i - n + 1))
}

function shift(date: string, days: number): string {
  const d = new Date(date + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * План списания минут: снимаем с завершённых записей дня, начиная с последней, пока не наберём `minutes`.
 * Возвращает новые значения минут по id (0 — запись удалить). Больше, чем есть, не списывается.
 */
export function subtractPlan(entries: TimeEntry[], date: string, track: TimeTrack, minutes: number): { id: string; minutes: number }[] {
  const done = entries.filter((e) => e.date === date && e.track === track && e.endedAt !== null && e.minutes > 0)
    .sort((a, b) => (b.endedAt ?? '').localeCompare(a.endedAt ?? ''))
  const plan: { id: string; minutes: number }[] = []
  let left = minutes
  for (const e of done) {
    if (left <= 0) break
    const take = Math.min(left, e.minutes)
    plan.push({ id: e.id, minutes: e.minutes - take })
    left -= take
  }
  return plan
}
