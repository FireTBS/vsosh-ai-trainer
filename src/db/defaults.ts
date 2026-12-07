import type { EgeGoal, Profile, Settings, StageDate } from './types'

// Значения по умолчанию из ТЗ (раздел 2, F1, раздел 3).
// Районный (муниципальный) этап ВсОШ ИИ в СПб: 9.12.2026 в 10:00 (сайты ИМЦ районов, распоряжение КО №1234-р от 09.10.2026).
export const MUNICIPAL_2026: StageDate = { start: '2026-12-09', end: '2026-12-09', note: 'СПб, 10:00, 180 мин. Площадку смотри на сайте ИМЦ своего района' }
// Заключительный этап 2026/27: 23–29.04.2027, Санкт-Петербург (проверено 07.12.2026).
export const FINAL_2027: StageDate = { start: '2027-04-23', end: '2027-04-29', note: 'Санкт-Петербург' }

export function defaultProfile(): Profile {
  return {
    id: 'me',
    weeklyHours: 8,
    studyDays: [0, 1, 2, 3, 4, 5],
    restDays: [6],
    busySlots: [],
    quietHoursStart: '23:00',
    quietHoursEnd: '08:00',
    loadLimitHours: 20,
    stageDates: {
      municipal: { ...MUNICIPAL_2026 },
      regional: {
        start: '2027-01-23',
        end: '2027-01-25',
        note: 'Окно 23–25.01, 2 компьютерных тура; точные дни ИИ не объявлены',
      },
      final: { ...FINAL_2027 },
    },
  }
}

export function defaultSettings(): Settings {
  return {
    id: 'settings',
    notifications: false,
    theme: 'system',
    backupReminderDay: 6,
  }
}

/** Цели по ЕГЭ: 100 баллов; даты экзаменов 2027 ещё не опубликованы */
export function defaultEgeGoals(): EgeGoal[] {
  return (['math', 'inf', 'rus'] as const).map((id) => ({ id, target: 100, examDate: null }))
}

/** Цели на день (минут): Евгений 6.12.2026 — с 7.12 по ~3 ч на олимпиады и на ЕГЭ */
export const DEFAULT_DAILY_GOALS = { olymp: 180, ege: 180 }
