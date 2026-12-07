import Dexie, { type EntityTable } from 'dexie'
import type {
  Activity,
  Attempt,
  EgeGoal,
  EgeMock,
  EgePractice,
  ErrorCard,
  PlanItem,
  Profile,
  Script,
  SentReminder,
  Session,
  Settings,
  Task,
  TimeEntry,
  QuizAnswer,
  QuizCard,
  Certificate,
  ChapterRead,
  LogicSolved,
  CodeSolution,
  Topic,
} from './types'
import { DEFAULT_DAILY_GOALS, FINAL_2027, MUNICIPAL_2026, defaultEgeGoals, defaultProfile, defaultSettings } from './defaults'
import { todayISO } from '../lib/dates'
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
  egeMocks!: EntityTable<EgeMock, 'id'>
  egePractice!: EntityTable<EgePractice, 'id'>
  egeGoals!: EntityTable<EgeGoal, 'id'>
  timeLog!: EntityTable<TimeEntry, 'id'>
  quizAnswers!: EntityTable<QuizAnswer, 'id'>
  quizCards!: EntityTable<QuizCard, 'qid'>
  certificates!: EntityTable<Certificate, 'id'>
  chapterReads!: EntityTable<ChapterRead, 'id'>
  logicSolved!: EntityTable<LogicSolved, 'id'>
  codeSolutions!: EntityTable<CodeSolution, 'id'>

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
    this.version(5).stores({ egeMocks: 'id, subject, date', egePractice: 'id, subject, task, date', egeGoals: 'id' })
    this.version(6).stores({ timeLog: 'id, date, track, endedAt' })
    this.version(7).stores({ quizAnswers: 'id, qid, topic, date', quizCards: 'qid, topic, due', certificates: 'id', chapterReads: 'id', logicSolved: 'id, date', codeSolutions: 'id' })
  }
}

export const db = new TrainerDB()

/** Создаёт профиль, настройки и карту тем при первом запуске; дописывает новые темы из обновлений, не трогая уровни существующих. */
export async function ensureSeeded(database: TrainerDB = db): Promise<void> {
  await database.transaction('rw', [database.profile, database.settings, database.topics, database.egeGoals], async () => {
    const profile = await database.profile.get('me')
    if (!profile) await database.profile.put(defaultProfile())
    else if (!profile.stageDates.municipal.start && todayISO() <= MUNICIPAL_2026.start!) {
      // дата районного этапа в СПб стала известна (проверено 03.12.2026)
      await database.profile.update('me', { 'stageDates.municipal': MUNICIPAL_2026 })
    }
    const pf = await database.profile.get('me')
    if (pf && !pf.stageDates.final.start) {
      // дата финала стала известна (проверено 07.12.2026)
      await database.profile.update('me', { 'stageDates.final': FINAL_2027 })
    }
    if (!(await database.settings.get('settings'))) await database.settings.put(defaultSettings())
    // режим Евгения с 7.12.2026: цели дня (с 6.12: 3 ч олимпиады + 3 ч ЕГЭ); часы олимпиады в профиле подстраиваем под цель
    const settings = await database.settings.get('settings')
    if (settings && !settings.dailyGoals) {
      await database.settings.update('settings', { dailyGoals: DEFAULT_DAILY_GOALS, dailyGoalsRev: 2 })
      const p = await database.profile.get('me')
      if (p) {
        const weekly = Math.round((DEFAULT_DAILY_GOALS.olymp * p.studyDays.length) / 60)
        const ege = Math.round((DEFAULT_DAILY_GOALS.ege * 7) / 60)
        await database.profile.update('me', { weeklyHours: weekly, loadLimitHours: Math.max(p.loadLimitHours, weekly + ege) })
      }
    } else if (settings?.dailyGoals && (settings.dailyGoalsRev ?? 1) < 2) {
      // 6.12.2026 Евгений поднял ЕГЭ до ~3 ч в день: старую цель 2 ч (её ставило приложение) меняем на 3 ч
      const g = settings.dailyGoals
      const next = g.ege === 120 ? { ...g, ege: DEFAULT_DAILY_GOALS.ege } : g
      await database.settings.update('settings', { dailyGoals: next, dailyGoalsRev: 2 })
      const p = await database.profile.get('me')
      if (p) await database.profile.update('me', { loadLimitHours: Math.max(p.loadLimitHours, p.weeklyHours + Math.round((next.ege * 7) / 60)) })
    }
    for (const g of defaultEgeGoals()) if (!(await database.egeGoals.get(g.id))) await database.egeGoals.put(g)
    const existing = new Set(await database.topics.toCollection().primaryKeys())
    const missing = seedTopics().filter((t) => !existing.has(t.id))
    if (missing.length) await database.topics.bulkAdd(missing)
  })
}

export function newId(): string {
  return crypto.randomUUID()
}
