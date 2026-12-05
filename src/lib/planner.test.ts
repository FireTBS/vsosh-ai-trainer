import { describe, expect, it } from 'vitest'
import { defaultProfile as baseProfile } from '../db/defaults'
// логика проверяется без районного этапа: его дату (9.12.2026) проверяет отдельный тест
const defaultProfile = () => { const p = baseProfile(); p.stageDates.municipal = { start: null, end: null, note: '' }; return p }
import { seedTopics } from '../data/topics'
import type { ErrorCard, Task } from '../db/types'
import { dailyPlan, scheduleWeeks, weekSchedule, weekStart, type DaySchedule } from './planner'

const opts = { lastMockDate: null, mockMinutes: 180 }
const sum = (w: DaySchedule[]) => w.reduce((s, d) => s + d.minutes, 0)

describe('недельное расписание', () => {
  it('weekStart находит понедельник', () => {
    expect(weekStart('2026-12-03')).toBe('2026-11-30') // четверг → понедельник
    expect(weekStart('2026-12-06')).toBe('2026-11-30') // воскресенье
  })

  it('ПРИЁМКА F8: 8 часов и один выходной — ровно 480 минут, тур не в день отдыха', () => {
    const p = defaultProfile() // 8 ч, отдых в воскресенье
    for (const last of [null, '2026-11-01', '2026-11-25']) {
      const w = weekSchedule(p, '2026-11-30', { ...opts, lastMockDate: last })
      expect(sum(w)).toBe(480)
      expect(w.filter((d) => d.kind === 'rest').map((d) => d.weekday)).toEqual([6])
      const rest = w.find((d) => d.kind === 'rest')!
      expect(rest.minutes).toBe(0)
      for (const d of w) if (d.kind === 'mock') expect(p.restDays).not.toContain(d.weekday)
    }
  })

  it('без туров минуты распределены поровну по учебным дням', () => {
    const w = weekSchedule(defaultProfile(), '2026-11-30', { ...opts, lastMockDate: '2026-11-25' })
    expect(w.filter((d) => d.kind === 'study').map((d) => d.minutes)).toEqual([80, 80, 80, 80, 80, 80])
  })

  it('никогда не превышает бюджет и учитывает лимит нагрузки', () => {
    const p = defaultProfile()
    p.weeklyHours = 10
    p.loadLimitHours = 12
    p.busySlots = [{ id: '1', weekday: 1, from: '16:00', to: '21:00', label: 'Репетитор', countsAsLoad: true }]
    const w = weekSchedule(p, '2026-11-30', opts)
    expect(sum(w)).toBe(7 * 60) // 12 − 5 = 7 часов, а не 10
  })

  it('тур раз в две недели', () => {
    const weeks = scheduleWeeks(defaultProfile(), '2026-11-30', 4, opts)
    const mocks = weeks.flat().filter((d) => d.kind === 'mock').map((d) => d.date)
    expect(mocks).toEqual(['2026-12-05', '2026-12-19'])
  })

  it('если выходных не выбрано, всё равно оставляет один день отдыха', () => {
    const p = defaultProfile()
    p.restDays = []
    const w = weekSchedule(p, '2026-11-30', opts)
    expect(w.filter((d) => d.kind === 'rest')).toHaveLength(1)
    expect(sum(w)).toBe(480)
  })

  it('за 7 дней до этапа нагрузка снижается, тура нет, в день этапа отдых', () => {
    const w = weekSchedule(defaultProfile(), '2027-01-18', opts) // региональный 23–25 января
    const byDate = Object.fromEntries(w.map((d) => [d.date, d]))
    expect(byDate['2027-01-18'].tapered).toBe(true)
    expect(w.some((d) => d.kind === 'mock')).toBe(false)
    expect(byDate['2027-01-23'].kind).toBe('stage')
    expect(byDate['2027-01-18'].minutes).toBeLessThan(80)
    expect(sum(w)).toBeLessThan(480)
  })
})

const topics = seedTopics()
const task = (id: string, topicId: string, difficulty: Task['difficulty']): Task => ({
  id, source: '', year: null, stage: '', grade: null, topicIds: [topicId], difficulty, url: 'https://x.ru', notes: '',
})
const day = (p: Partial<DaySchedule> = {}): DaySchedule => ({ date: '2026-12-03', weekday: 3, kind: 'study', minutes: 90, tapered: false, ...p })
const card: ErrorCard = { id: 'c1', attemptId: 'a', topicId: null, errorType: 'bug', lesson: '', box: 1, nextReviewDate: '2026-12-03' }

describe('план на день', () => {
  it('повторения идут первыми', () => {
    const items = dailyPlan({ day: day(), topics, tasks: [task('t1', 'd-linreg', 1)], attempts: [], cards: [card], daysToStage: null })
    expect(items[0]).toEqual({ type: 'review', refId: 'c1', minutes: 5 })
    expect(items[1]).toMatchObject({ type: 'task', refId: 't1' })
  })

  it('берёт задачи сложностью на 1 выше уровня и не более одной новой темы', () => {
    const t = topics.map((x) => (x.id === 'd-valid' ? { ...x, level: 1 as const } : x))
    const tasks = [task('a', 'd-linreg', 1), task('b', 'd-setup', 1), task('c', 'd-valid', 3), task('d', 'd-valid', 2)]
    const items = dailyPlan({ day: day({ minutes: 200 }), topics: t, tasks, attempts: [], cards: [], daysToStage: null })
    const taskIds = items.filter((i) => i.type === 'task').map((i) => (i as { refId: string }).refId)
    // новая тема (уровень 0) только одна: d-setup или d-linreg, плюс d-valid сложности 2
    expect(taskIds).toContain('d')
    expect(taskIds).not.toContain('c')
    expect(taskIds.filter((x) => x === 'a' || x === 'b')).toHaveLength(1)
  })

  it('в день тура — повторения и тур, в день отдыха — отдых', () => {
    expect(dailyPlan({ day: day({ kind: 'mock', minutes: 180 }), topics, tasks: [], attempts: [], cards: [card], daysToStage: null }).map((i) => i.type)).toEqual(['review', 'mock'])
    expect(dailyPlan({ day: day({ kind: 'rest', minutes: 0 }), topics, tasks: [], attempts: [], cards: [card], daysToStage: null })).toEqual([{ type: 'rest', minutes: 0 }])
  })

  it('не больше 5 задач и не больше времени дня', () => {
    const tasks = Array.from({ length: 20 }, (_, i) => task(`t${i}`, 'd-linreg', 1))
    const items = dailyPlan({ day: day({ minutes: 600 }), topics, tasks, attempts: [], cards: [], daysToStage: null })
    expect(items.length).toBeLessThanOrEqual(5)
    const small = dailyPlan({ day: day({ minutes: 60 }), topics, tasks, attempts: [], cards: [], daysToStage: null })
    expect(small.reduce((s, i) => s + i.minutes, 0)).toBeLessThanOrEqual(60)
  })

  it('если задач по теме нет, предлагает тему', () => {
    const items = dailyPlan({ day: day({ minutes: 30 }), topics, tasks: [], attempts: [], cards: [], daysToStage: null })
    expect(items[0]).toMatchObject({ type: 'topic' })
  })
})
