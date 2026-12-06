// Экспорт и импорт всех данных в JSON (F11).
import type { TrainerDB } from '../db/db'
import type { Settings } from '../db/types'
import { daysBetween } from './dates'
import { weekdayOf } from './planner'

export const BACKUP_TABLES = [
  'profile', 'settings', 'topics', 'tasks', 'attempts', 'errorCards', 'sessions', 'planItems', 'scripts', 'activity',
  'egeMocks', 'egePractice', 'egeGoals', 'timeLog',
  'quizAnswers', 'quizCards', 'certificates', 'chapterReads', 'logicSolved', 'codeSolutions',
] as const
type TableName = (typeof BACKUP_TABLES)[number]

export interface Backup {
  app: 'vsosh-ai-trainer'
  schema: number
  exportedAt: string
  data: Record<TableName, unknown[]>
}

export async function exportAll(db: TrainerDB): Promise<Backup> {
  const data = {} as Record<TableName, unknown[]>
  await db.transaction('r', BACKUP_TABLES.map((t) => db.table(t)), async () => {
    for (const t of BACKUP_TABLES) data[t] = await db.table(t).toArray()
  })
  return { app: 'vsosh-ai-trainer', schema: db.verno, exportedAt: new Date().toISOString(), data }
}

/** Проверяет файл и полностью заменяет данные. Возвращает число записей по таблицам. */
export async function importAll(db: TrainerDB, raw: unknown): Promise<Record<string, number>> {
  const b = raw as Partial<Backup>
  if (!b || b.app !== 'vsosh-ai-trainer' || typeof b.data !== 'object' || b.data === null) {
    throw new Error('Это не резервная копия ВсОШ-ИИ Тренера')
  }
  if ((b.schema ?? 0) > db.verno) throw new Error('Копия сделана более новой версией приложения. Обнови приложение.')
  for (const t of BACKUP_TABLES) {
    const rows = (b.data as Record<string, unknown>)[t]
    if (rows !== undefined && !Array.isArray(rows)) throw new Error(`Повреждена таблица ${t}`)
  }
  const counts: Record<string, number> = {}
  await db.transaction('rw', BACKUP_TABLES.map((t) => db.table(t)), async () => {
    for (const t of BACKUP_TABLES) {
      const rows = ((b.data as Record<string, unknown[]>)[t] ?? []) as object[]
      await db.table(t).clear()
      await db.table(t).bulkPut(rows)
      counts[t] = rows.length
    }
  })
  return counts
}

/** Пора напомнить о резервной копии: выбранный день недели и копии не было 6+ дней. */
export function isBackupDue(settings: Settings, today: string): boolean {
  if (weekdayOf(today) !== settings.backupReminderDay) return false
  if (!settings.lastBackupAt) return true
  return daysBetween(settings.lastBackupAt.slice(0, 10), today) >= 6
}
