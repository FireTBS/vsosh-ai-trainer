import { describe, expect, it } from 'vitest'
import { dueReminders, inQuietHours, type ReminderState } from './reminders'

const at = (h: number, m = 0) => new Date(2026, 11, 3, h, m)
const base = (p: Partial<ReminderState> = {}): ReminderState => ({
  now: at(10), enabled: true, quietStart: '23:00', quietEnd: '08:00', dueReviews: 2, planTasks: 3,
  isRestDay: false, isMockDay: false, stages: [], backupDue: false, sent: new Set(), ...p,
})

describe('тихий режим', () => {
  it('работает через полночь', () => {
    expect(inQuietHours(at(23, 30), '23:00', '08:00')).toBe(true)
    expect(inQuietHours(at(7, 59), '23:00', '08:00')).toBe(true)
    expect(inQuietHours(at(8, 0), '23:00', '08:00')).toBe(false)
    expect(inQuietHours(at(14), '13:00', '15:00')).toBe(true)
  })
})

describe('напоминания', () => {
  it('план дня утром, без повторной отправки', () => {
    const r = dueReminders(base())
    expect(r.map((x) => x.tag)).toEqual(['plan:2026-12-03'])
    expect(r[0].body).toBe('2 повторения, 3 задачи')
    expect(dueReminders(base({ sent: new Set(['plan:2026-12-03']) }))).toEqual([])
  })
  it('ничего в тихий режим и если выключено', () => {
    expect(dueReminders(base({ now: at(23, 10) }))).toEqual([])
    expect(dueReminders(base({ enabled: false }))).toEqual([])
  })
  it('вечером напоминает о несделанных повторениях', () => {
    const tags = dueReminders(base({ now: at(20), sent: new Set(['plan:2026-12-03']) })).map((x) => x.tag)
    expect(tags).toEqual(['reviews:2026-12-03'])
  })
  it('до этапа 30/14/7/3/1 дней', () => {
    const r = dueReminders(base({ stages: [{ name: 'Региональный этап', daysLeft: 7 }, { name: 'Заключительный этап', daysLeft: 10 }] }))
    expect(r[0].title).toBe('Региональный этап: через 7 дней')
    expect(r.filter((x) => x.tag.startsWith('stage'))).toHaveLength(1)
    expect(dueReminders(base({ stages: [{ name: 'Э', daysLeft: 1 }] }))[0].title).toBe('Э: завтра')
  })
  it('в день отдыха нет плана, но есть резервная копия', () => {
    expect(dueReminders(base({ isRestDay: true, backupDue: true })).map((x) => x.tag)).toEqual(['backup:2026-12-03'])
  })
})
