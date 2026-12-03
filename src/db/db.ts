import Dexie, { type EntityTable } from 'dexie'
import type {
  Activity,
  Attempt,
  ErrorCard,
  PlanItem,
  Profile,
  Script,
  SentReminder,
  Session,
  Settings,
  Task,
  Topic,
} from './types'
import { defaultProfile, defaultSettings } from './defaults'
import { seedTopics } from '../data/topics'

// Все данные живут только в IndexedDB этого браузера (раздел 6 ТЗ).
export class TrainerDB extends Dexie {
  profile!: EntityTable<Profile, 'id'>
  settings!: EntityTable<Settings, 'id'>
  topics!: EntityTable<Topic, 'id'>
  tasks!: EntityTable<Task, 'id'>
  attempts!: EntityTable<Attempt, 'id'>
  errorCards!: EntityTable<ErrorCard, 'id'>
  sessions!: EntityTable<Session, 'id'>
  planItems!: EntityTable<PlanItem, 'id'>
  scripts!: EntityTable<Script, 'id'>
  activity!: EntityTable<Activity, 'date'>
  reminders!: EntityTable<SentReminder, 'tag'>

  constructor(name = 'vsosh-ai-trainer') {
    super(name)
    this.version(1).stores({
      profile: 'id',
      settings: 'id',
      topics: 'id, blockId, level, priority, parentId',
      tasks: 'id, source, year, stage, difficulty, *topicIds',
      attempts: 'id, taskId, date, result',
      errorCards: 'id, attemptId, topicId, box, nextReviewDate',
      sessions: 'id, type, startedAt',
      planItems: 'id, date, type, status',
    })
    this.version(2).stores({ scripts: 'id, name, updatedAt' })
    this.version(3).stores({ activity: 'date' })
    this.version(4).stores({ reminders: 'tag, at' })
  }
}

export const db = new TrainerDB()

/** Создаёт профиль, настройки и карту тем при первом запуске; дописывает новые темы из обновлений, не трогая уровни существующих. */
export async function ensureSeeded(database: TrainerDB = db): Promise<void> {
  await database.transaction('rw', database.profile, database.settings, database.topics, async () => {
    if (!(await database.profile.get('me'))) await database.profile.put(defaultProfile())
    if (!(await database.settings.get('settings'))) await database.settings.put(defaultSettings())
    const existing = new Set(await database.topics.toCollection().primaryKeys())
    const missing = seedTopics().filter((t) => !existing.has(t.id))
    if (missing.length) await database.topics.bulkAdd(missing)
  })
}

export function newId(): string {
  return crypto.randomUUID()
}
