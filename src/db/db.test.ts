import { describe, expect, it } from 'vitest'
import { TrainerDB, ensureSeeded } from './db'

describe('база данных', () => {
  it('при первом запуске создаёт профиль по умолчанию и не перезаписывает его потом', async () => {
    const db = new TrainerDB('test-seed')
    await ensureSeeded(db)
    const p = await db.profile.get('me')
    expect(p?.weeklyHours).toBe(8)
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
})
