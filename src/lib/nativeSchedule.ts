// Расписание локальных уведомлений для Android-приложения (F10). Чистая функция.
// В APK уведомления планируются заранее на 14 дней и приходят точно по времени, даже если приложение закрыто.
import type { ErrorCard, Profile, Settings } from '../db/types'
import { STAGE_NAMES, daysBetween } from './dates'
import { addDays } from './leitner'
import { restDaysOf, weekdayOf } from './planner'
import { STAGE_MILESTONES } from './reminders'

export interface ScheduledNote {
  id: number
  title: string
  body: string
  at: Date
  url: string
}

const DAYS_AHEAD = 14

/** короткие зовы в Академию на перемене, по кругу */
const ACADEMY_LINES = [
  '10 вопросов за 5 минут — и серия дней продолжается 🔥',
  'Задача дня на логику уже ждёт. Решишь без подсказки?',
  'Ошибки прошлых дней вернулись на повтор — закрой их, пока свежо.',
  'Одна глава учебника — +20 опыта и на шаг ближе к БВИ.',
  'Блиц на 5 вопросов: проверь, держится ли тема.',
  'Задача с кодом в стиле районного этапа — Python прямо в телефоне.',
  'Сертификат «средний» по одной теме — сегодня реально.',
]

function at(date: string, hhmm: string): Date {
  const [y, m, d] = date.split('-').map(Number)
  const [h, min] = hhmm.split(':').map(Number)
  return new Date(y, m - 1, d, h, min)
}

const plural = (n: number, one: string, few: string, many: string) => {
  const n10 = n % 10, n100 = n % 100
  return n10 === 1 && n100 !== 11 ? one : n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14) ? few : many
}

function isStageDay(profile: Profile, date: string): boolean {
  return Object.values(profile.stageDates).some((s) => s.start && date >= s.start && date <= (s.end && s.end >= s.start ? s.end : s.start))
}

export function nativeSchedule(input: {
  profile: Profile; settings: Settings; cards: ErrorCard[]; today: string; now: Date
  /** минуты, уже записанные сегодня (олимпиады, ЕГЭ) */
  timeToday?: { olymp: number; ege: number }
}): ScheduledNote[] {
  const { profile, settings, cards, today, now, timeToday } = input
  if (!settings.notifications) return []
  const rest = new Set(restDaysOf(profile))
  const morning = profile.quietHoursEnd // первое время после тихого режима
  const notes: ScheduledNote[] = []
  let id = 1
  const push = (n: Omit<ScheduledNote, 'id'>) => { if (n.at > now) notes.push({ ...n, id: id++ }) }

  for (let i = 0; i < DAYS_AHEAD; i++) {
    const date = addDays(today, i)
    const due = cards.filter((c) => c.nextReviewDate <= date).length
    if (!rest.has(weekdayOf(date)) && !isStageDay(profile, date)) {
      push({
        title: 'План на сегодня',
        body: due ? `Сначала ${due} ${plural(due, 'повторение', 'повторения', 'повторений')}, потом задачи по плану.` : 'Открой приложение: задачи на сегодня уже подобраны.',
        at: at(date, morning),
        url: '#/',
      })
      if (due) push({ title: 'Повторения ждут', body: `Если ещё не повторил: ${due} шт., минут ${due * 5}.`, at: at(date, '19:00'), url: '#/errors' })
    }
    if (!isStageDay(profile, date)) {
      push({ title: '🧠 Академия: разминка на перемене', body: ACADEMY_LINES[(i + Number(date.slice(8))) % ACADEMY_LINES.length], at: at(date, '11:20'), url: '#/academy' })
    }
    // контроль режима «цели дня по олимпиадам и ЕГЭ»: днём и вечером спрашиваем, сколько сделано
    const goals = settings.dailyGoals
    if (goals && !isStageDay(profile, date)) {
      const h = (m: number) => `${Math.round((m / 60) * 10) / 10} ч`
      for (const [time, title] of [['14:00', 'Как продвигается день?'], ['20:00', 'Итоги дня: всё сделал?']] as const) {
        if (i === 0 && timeToday) {
          const leftO = Math.max(0, goals.olymp - timeToday.olymp)
          const leftE = Math.max(0, goals.ege - timeToday.ege)
          if (leftO + leftE === 0) continue
          push({ title, body: `Сейчас: олимпиады ${h(timeToday.olymp)} из ${h(goals.olymp)}, ЕГЭ ${h(timeToday.ege)} из ${h(goals.ege)}. Осталось ${h(leftO + leftE)}. Почему не сделал? Включай таймер.`, at: at(date, time), url: '#/' })
        } else {
          push({ title, body: `Цель дня: олимпиады ${h(goals.olymp)} и ЕГЭ ${h(goals.ege)}. Отметь время в приложении.`, at: at(date, time), url: '#/' })
        }
      }
    }
    for (const [key, s] of Object.entries(profile.stageDates) as [keyof typeof STAGE_NAMES, Profile['stageDates']['regional']][]) {
      if (!s.start) continue
      const left = daysBetween(date, s.start)
      if (STAGE_MILESTONES.includes(left)) {
        push({
          title: `${STAGE_NAMES[key]}: ${left === 1 ? 'завтра' : `через ${left} ${plural(left, 'день', 'дня', 'дней')}`}`,
          body: left <= 7 ? 'Нагрузка уже снижена. Повторения и сон важнее новых тем.' : 'Загляни в план: тур и повторения на месте.',
          at: at(date, '10:00'),
          url: '#/plan',
        })
      }
    }
    if (weekdayOf(date) === settings.backupReminderDay) {
      const last = settings.lastBackupAt?.slice(0, 10)
      if (!last || daysBetween(last, date) >= 6) {
        push({ title: 'Резервная копия', body: 'Сохрани копию данных: «Ещё» → «Настройки и экспорт».', at: at(date, '12:00'), url: '#/settings' })
      }
    }
  }
  // тихий режим: ничего не ставим в тихие часы
  return notes.filter((n) => !inQuiet(n.at, profile.quietHoursStart, profile.quietHoursEnd))
}

function inQuiet(d: Date, start: string, end: string): boolean {
  const t = d.getHours() * 60 + d.getMinutes()
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  const s = sh * 60 + sm, e = eh * 60 + em
  if (s === e) return false
  return s < e ? t >= s && t < e : t >= s || t < e
}
