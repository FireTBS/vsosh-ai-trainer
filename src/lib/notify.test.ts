import { describe, expect, it } from 'vitest'
import { TrainerDB, ensureSeeded } from '../db/db'
import { checkReminders } from './notify'

describe('checkReminders', () => {
  it('показывает план дня один раз и ничего, если выключено', async () => {
    const db = new TrainerDB('notify-test')
    await ensureSeeded(db)
    const shown: string[] = []
    const shower = { showNotification: async (title: string) => { shown.push(title) } }
    const now = new Date(2026, 11, 3, 10, 0) // четверг, 10:00
    expect(await checkReminders(db, shower, now)).toEqual([])
    await db.settings.update('settings', { notifications: true })
    await db.errorCards.add({ id: 'c', attemptId: 'a', topicId: null, errorType: 'bug', lesson: '', box: 1, nextReviewDate: '2026-12-03' })
    await checkReminders(db, shower, now)
    expect(shown).toEqual(['План на сегодня'])
    await checkReminders(db, shower, now)
    expect(shown).toHaveLength(1)
    await checkReminders(db, shower, new Date(2026, 11, 3, 23, 30)) // тихий режим
    expect(shown).toHaveLength(1)
    await checkReminders(db, shower, new Date(2026, 11, 3, 20, 0))
    expect(shown).toEqual(['План на сегодня', 'Повторения ждут'])
    db.close()
  })
})
