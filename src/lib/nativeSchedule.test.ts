import { describe, expect, it } from 'vitest'
import { defaultProfile as baseProfile, defaultSettings } from '../db/defaults'
// логика проверяется без районного этапа: его дату (9.12.2026) проверяет отдельный тест
const defaultProfile = () => { const p = baseProfile(); p.stageDates.municipal = { start: null, end: null, note: '' }; return p }
import type { ErrorCard } from '../db/types'
import { nativeSchedule } from './nativeSchedule'

const settings = { ...defaultSettings(), notifications: true, lastBackupAt: '2026-12-03T10:00:00Z' }
const card: ErrorCard = { id: 'c', attemptId: 'a', topicId: null, errorType: 'bug', lesson: '', box: 1, nextReviewDate: '2026-12-04' }

describe('расписание уведомлений в APK', () => {
  it('план каждый учебный день в 08:00, без воскресений и прошедшего времени', () => {
    const n = nativeSchedule({ profile: defaultProfile(), settings, cards: [], today: '2026-12-03', now: new Date(2026, 11, 3, 10, 0) })
    const plans = n.filter((x) => x.title === 'План на сегодня')
    expect(plans[0].at).toEqual(new Date(2026, 11, 4, 8, 0)) // сегодня 08:00 уже прошло
    expect(plans.some((x) => x.at.getDay() === 0)).toBe(false)
    expect(plans).toHaveLength(11) // 13 будущих дней, из них 2 воскресенья
  })
  it('повторения вечером, этапы и выключение', () => {
    const p = defaultProfile()
    p.stageDates.municipal = { start: '2026-12-10', end: null, note: '' }
    const n = nativeSchedule({ profile: p, settings, cards: [card], today: '2026-12-03', now: new Date(2026, 11, 3, 10, 0) })
    expect(n.find((x) => x.title === 'Повторения ждут')?.at).toEqual(new Date(2026, 11, 4, 19, 0))
    expect(n.find((x) => x.title.startsWith('Муниципальный этап: через 3'))?.at).toEqual(new Date(2026, 11, 7, 10, 0))
    expect(n.find((x) => x.title === 'Муниципальный этап: завтра')).toBeTruthy()
    expect(new Set(n.map((x) => x.id)).size).toBe(n.length)
    expect(nativeSchedule({ profile: p, settings: { ...settings, notifications: false }, cards: [], today: '2026-12-03', now: new Date() })).toEqual([])
  })
})

describe('контроль режима 3+2', () => {
  it('сегодня спрашивает про остаток, при выполненной цели молчит', () => {
    const settings = { ...defaultSettings(), notifications: true, dailyGoals: { olymp: 180, ege: 120 } }
    const base = { profile: defaultProfile(), settings, cards: [], today: '2026-12-07', now: new Date(2026, 11, 7, 10, 0) }
    const notes = nativeSchedule({ ...base, timeToday: { olymp: 60, ege: 0 } }).filter((n) => n.at.getDate() === 7 && /продвигается|Итоги/.test(n.title))
    expect(notes).toHaveLength(2)
    expect(notes[0].body).toContain('Осталось 4 ч')
    expect(nativeSchedule({ ...base, timeToday: { olymp: 180, ege: 120 } }).filter((n) => n.at.getDate() === 7 && /Итоги/.test(n.title))).toHaveLength(0)
  })
})

describe('Академия в уведомлениях', () => {
  it('зовёт на разминку в 11:20 и ведёт в Академию', () => {
    const n = nativeSchedule({ profile: defaultProfile(), settings, cards: [], today: '2026-12-03', now: new Date(2026, 11, 3, 10, 0) })
    const a = n.filter((x) => x.url === '#/academy')
    expect(a.length).toBeGreaterThan(5)
    expect(a[0].at).toEqual(new Date(2026, 11, 3, 11, 20))
  })
})
