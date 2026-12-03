// Напоминания (F10): что показать сейчас. Чистая функция, используется и страницей, и service worker.

export interface ReminderState {
  now: Date
  enabled: boolean
  quietStart: string // "23:00"
  quietEnd: string // "08:00"
  dueReviews: number
  planTasks: number
  isRestDay: boolean
  isMockDay: boolean
  stages: { name: string; daysLeft: number | null }[]
  backupDue: boolean
  /** Уже показанные напоминания (теги) */
  sent: Set<string>
}

export interface Reminder {
  tag: string
  title: string
  body: string
  url: string
}

export const STAGE_MILESTONES = [30, 14, 7, 3, 1]
const EVENING_HOUR = 19

function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** Тихий режим, в том числе через полночь (23:00–08:00). */
export function inQuietHours(now: Date, start: string, end: string): boolean {
  const t = now.getHours() * 60 + now.getMinutes()
  const s = minutesOf(start)
  const e = minutesOf(end)
  if (s === e) return false
  return s < e ? t >= s && t < e : t >= s || t < e
}

function localDate(now: Date): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

const plural = (n: number, one: string, few: string, many: string) => {
  const n10 = n % 10, n100 = n % 100
  return n10 === 1 && n100 !== 11 ? one : n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14) ? few : many
}

export function dueReminders(s: ReminderState): Reminder[] {
  if (!s.enabled || inQuietHours(s.now, s.quietStart, s.quietEnd)) return []
  const date = localDate(s.now)
  const out: Reminder[] = []
  const add = (r: Reminder) => { if (!s.sent.has(r.tag)) out.push(r) }

  for (const st of s.stages) {
    if (st.daysLeft !== null && STAGE_MILESTONES.includes(st.daysLeft)) {
      add({
        tag: `stage:${st.name}:${st.daysLeft}:${date}`,
        title: `${st.name}: ${st.daysLeft === 1 ? 'завтра' : `через ${st.daysLeft} ${plural(st.daysLeft, 'день', 'дня', 'дней')}`}`,
        body: st.daysLeft <= 7 ? 'Нагрузка уже снижена. Повторения и сон важнее новых тем.' : 'Загляни в план: тур и повторения на месте.',
        url: '#/plan',
      })
    }
  }

  if (!s.isRestDay && (s.planTasks > 0 || s.dueReviews > 0 || s.isMockDay)) {
    const parts: string[] = []
    if (s.dueReviews) parts.push(`${s.dueReviews} ${plural(s.dueReviews, 'повторение', 'повторения', 'повторений')}`)
    if (s.isMockDay) parts.push('тренировочный тур')
    else if (s.planTasks) parts.push(`${s.planTasks} ${plural(s.planTasks, 'задача', 'задачи', 'задач')}`)
    add({ tag: `plan:${date}`, title: 'План на сегодня', body: parts.join(', '), url: '#/' })
  }

  if (s.dueReviews > 0 && s.now.getHours() >= EVENING_HOUR) {
    add({
      tag: `reviews:${date}`,
      title: 'Повторения ждут',
      body: `Осталось ${s.dueReviews} ${plural(s.dueReviews, 'повторение', 'повторения', 'повторений')}, это минут ${s.dueReviews * 5}.`,
      url: '#/errors',
    })
  }

  if (s.backupDue) add({ tag: `backup:${date}`, title: 'Резервная копия', body: 'Сохрани копию данных: «Ещё» → «Настройки и экспорт».', url: '#/settings' })
  return out
}
