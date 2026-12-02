import type { Profile, StageDate, StageKey } from '../db/types'

export const STAGE_NAMES: Record<StageKey, string> = {
  municipal: 'Муниципальный этап',
  regional: 'Региональный этап',
  final: 'Заключительный этап',
}

const STAGE_ORDER: StageKey[] = ['municipal', 'regional', 'final']

/** Сегодняшняя дата в локальном времени как YYYY-MM-DD. */
export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Разница в календарных днях между двумя датами YYYY-MM-DD (b − a). */
export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000)
}

export type CountdownStatus =
  | { kind: 'upcoming'; stage: StageKey; days: number; date: StageDate }
  | { kind: 'ongoing'; stage: StageKey; date: StageDate }
  | { kind: 'unknown'; stage: StageKey; date: StageDate }
  | { kind: 'none' }

/**
 * Ближайший этап для обратного отсчёта.
 * Прошедшие этапы пропускаются. Этап без точной даты показывается
 * как «дата не объявлена», только если нет этапа раньше с известной датой.
 */
export function nextStage(profile: Profile, today: string = todayISO()): CountdownStatus {
  for (const key of STAGE_ORDER) {
    const d = profile.stageDates[key]
    if (!d.start) {
      // Муниципальный без даты не блокирует отсчёт до регионального:
      // его окно может уже пройти, а пользователь просто не ввёл дату.
      if (key === 'municipal') continue
      return { kind: 'unknown', stage: key, date: d }
    }
    const end = d.end && d.end >= d.start ? d.end : d.start
    if (today > end) continue
    if (today >= d.start) return { kind: 'ongoing', stage: key, date: d }
    return { kind: 'upcoming', stage: key, days: daysBetween(today, d.start), date: d }
  }
  return { kind: 'none' }
}

/** «1 день», «3 дня», «7 дней» */
export function pluralDays(n: number): string {
  const n10 = n % 10
  const n100 = n % 100
  if (n10 === 1 && n100 !== 11) return `${n} день`
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return `${n} дня`
  return `${n} дней`
}

const MONTHS = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
]

/** «23 января 2027» или «23–25 января 2027» */
export function formatStageDate(d: StageDate): string {
  if (!d.start) return d.note || 'дата не указана'
  const [sy, sm, sd] = d.start.split('-').map(Number)
  if (!d.end || d.end === d.start) return `${sd} ${MONTHS[sm - 1]} ${sy}`
  const [ey, em, ed] = d.end.split('-').map(Number)
  if (sy === ey && sm === em) return `${sd}–${ed} ${MONTHS[sm - 1]} ${sy}`
  return `${sd} ${MONTHS[sm - 1]} ${sy} – ${ed} ${MONTHS[em - 1]} ${ey}`
}
