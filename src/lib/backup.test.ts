import { describe, expect, it } from 'vitest'
import { TrainerDB, ensureSeeded } from '../db/db'
import { addErrorCard, recordAttempt } from '../db/actions'
import { defaultSettings } from '../db/defaults'
import { BACKUP_TABLES, exportAll, importAll, isBackupDue } from './backup'

describe('экспорт и импорт', () => {
  it('ПРИЁМКА F11: полный круг без потери записей', async () => {
    const a = new TrainerDB('backup-a')
    await ensureSeeded(a)
    await a.tasks.bulkAdd(Array.from({ length: 150 }, (_, i) => ({
      id: `t${i}`, source: 'S', year: 2025, stage: 'рег', grade: 11, topicIds: ['d-knn'], difficulty: 2 as const, url: `https://x.ru/${i}`, notes: `«кавычки» и "${i}"`,
    })))
    const at = await recordAttempt({ taskId: 't1', result: 'failed', minutes: 20 }, a)
    await addErrorCard({ attemptId: at.id, topicId: 'd-knn', errorType: 'bug', lesson: 'урок' }, a)
    await a.scripts.add({ id: 's', name: 'скрипт', code: 'print(1)', updatedAt: '2026-12-03' })
    await a.profile.update('me', { weeklyHours: 12 })

    const json = JSON.parse(JSON.stringify(await exportAll(a)))
    const b = new TrainerDB('backup-b')
    await ensureSeeded(b)
    await b.tasks.add({ id: 'лишняя', source: '', year: null, stage: '', grade: null, topicIds: [], difficulty: 1, url: 'https://y.ru', notes: '' })
    await importAll(b, json)

    for (const t of BACKUP_TABLES) {
      expect(await b.table(t).toArray(), t).toEqual(await a.table(t).toArray())
    }
    expect(await b.tasks.get('лишняя')).toBeUndefined()
    a.close(); b.close()
  })

  it('отклоняет чужой файл и ничего не меняет', async () => {
    const b = new TrainerDB('backup-c')
    await ensureSeeded(b)
    const before = await b.topics.count()
    await expect(importAll(b, { hello: 1 })).rejects.toThrow('не резервная копия')
    expect(await b.topics.count()).toBe(before)
    b.close()
  })

  it('напоминание о копии раз в неделю в выбранный день', () => {
    const s = { ...defaultSettings(), backupReminderDay: 6 as const } // воскресенье
    expect(isBackupDue(s, '2026-12-06')).toBe(true)
    expect(isBackupDue(s, '2026-12-05')).toBe(false)
    expect(isBackupDue({ ...s, lastBackupAt: '2026-12-04T10:00:00Z' }, '2026-12-06')).toBe(false)
    expect(isBackupDue({ ...s, lastBackupAt: '2026-11-29T10:00:00Z' }, '2026-12-06')).toBe(true)
  })
})
