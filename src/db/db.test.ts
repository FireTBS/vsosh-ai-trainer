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
})
