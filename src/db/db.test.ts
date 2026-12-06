import { describe, expect, it, vi } from 'vitest'
import { TrainerDB, ensureSeeded } from './db'

describe('база данных', () => {
  it('при первом запуске создаёт профиль по умолчанию и не перезаписывает его потом', async () => {
    const db = new TrainerDB('test-seed')
    await ensureSeeded(db)
    const p = await db.profile.get('me')
    expect(p?.weeklyHours).toBe(18) // 3 ч олимпиад × 6 учебных дней
    expect(p?.stageDates.regional.start).toBe('2027-01-23')

    await db.profile.update('me', { weeklyHours: 6 })
    await ensureSeeded(db)
    expect((await db.profile.get('me'))?.weeklyHours).toBe(6)
    db.close()
  })

  it('дописывает новые темы карты и сохраняет уровни старых', async () => {
    const db = new TrainerDB('test-topics-migrate')
    await ensureSeeded(db)
    expect(await db.topics.count()).toBe(56)
    await db.topics.update('a-comb', { level: 3 })
    await db.topics.bulkDelete(['a-geom', 'd-rank'])
    await ensureSeeded(db)
    expect(await db.topics.count()).toBe(56)
    expect((await db.topics.get('a-comb'))?.level).toBe(3)
    expect((await db.topics.get('d-rank'))?.blockId).toBe('D')
    db.close()
  })

  it('создаёт цели ЕГЭ и дописывает дату районного этапа в старый профиль', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 5, 12))
    const db = new TrainerDB('test-ege-seed')
    await ensureSeeded(db)
    expect((await db.egeGoals.toArray()).map((g) => g.id).sort()).toEqual(['inf', 'math', 'rus'])
    await db.profile.update('me', { 'stageDates.municipal': { start: null, end: null, note: '' } })
    await ensureSeeded(db)
    expect((await db.profile.get('me'))?.stageDates.municipal.start).toBe('2026-12-09')
    db.close()
    vi.useRealTimers()
  })

  it('цель ЕГЭ 2 ч, поставленная приложением, становится 3 ч; своя цель не трогается', async () => {
    const db = new TrainerDB('test-goals')
    await ensureSeeded(db)
    expect((await db.settings.get('settings'))?.dailyGoals).toEqual({ olymp: 180, ege: 180 })
    await db.settings.update('settings', { dailyGoals: { olymp: 180, ege: 120 }, dailyGoalsRev: undefined })
    await ensureSeeded(db)
    expect((await db.settings.get('settings'))?.dailyGoals?.ege).toBe(180)
    await db.settings.update('settings', { dailyGoals: { olymp: 180, ege: 90 } })
    await ensureSeeded(db)
    expect((await db.settings.get('settings'))?.dailyGoals?.ege).toBe(90)
    db.close()
  })
})
