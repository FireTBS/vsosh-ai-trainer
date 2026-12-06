// Модель данных по разделу 8 ТЗ.
// Даты хранятся строками ISO (YYYY-MM-DD) в локальном времени пользователя.

/** День недели: 0 = понедельник … 6 = воскресенье */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

/** Дата этапа. Если точная дата не объявлена, start = null, а note объясняет, что известно. */
export interface StageDate {
  start: string | null
  end: string | null
  note: string
}

export type StageKey = 'municipal' | 'regional' | 'final'

/** Занятое время: репетитор, школа, пробник ЕГЭ и т. п. */
export interface BusySlot {
  id: string
  weekday: Weekday
  from: string // "HH:MM"
  to: string // "HH:MM"
  label: string
  /** Считать ли это в общую недельную нагрузку (репетитор по ЕГЭ — да, школа — обычно нет) */
  countsAsLoad: boolean
}

export interface Profile {
  id: 'me'
  weeklyHours: number
  /** Дни, когда можно заниматься олимпиадой */
  studyDays: Weekday[]
  restDays: Weekday[]
  busySlots: BusySlot[]
  quietHoursStart: string // "23:00"
  quietHoursEnd: string // "08:00"
  /** Лимит общей недельной нагрузки: олимпиада + ЕГЭ + репетиторы, часов */
  loadLimitHours: number
  stageDates: Record<StageKey, StageDate>
}

export type TopicLevel = 0 | 1 | 2 | 3 | 4
export type BlockId = 'A' | 'B' | 'C' | 'D'

export interface Topic {
  id: string
  blockId: BlockId
  name: string
  priority: 1 | 2 | 3 | 4 | 5
  level: TopicLevel
  parentId: string | null
  resources: { title: string; url: string }[]
}

export interface Task {
  id: string
  source: string
  year: number | null
  stage: string
  grade: number | null
  topicIds: string[]
  difficulty: 1 | 2 | 3 | 4 | 5
  url: string
  notes: string
}

export type AttemptResult = 'solved' | 'hint' | 'failed'
export type ErrorType = 'theory' | 'bug' | 'careless' | 'time' | 'approach'

export interface Attempt {
  id: string
  taskId: string
  date: string
  result: AttemptResult
  minutes: number
  errorType: ErrorType | null
  note: string
}

export interface ErrorCard {
  id: string
  attemptId: string
  topicId: string | null
  errorType: ErrorType
  lesson: string
  box: 1 | 2 | 3 | 4 | 5
  nextReviewDate: string
}

export interface Session {
  id: string
  /** diagnostic — входная диагностика (F3), расширение модели из раздела 8 */
  type: 'mock' | 'practice' | 'diagnostic'
  taskIds: string[]
  plannedMinutes: number
  startedAt: string | null
  endedAt: string | null
  totalScore: number | null
  notes: string
  /** Результаты по задачам уже записаны */
  resultsSaved?: boolean
}

export interface PlanItem {
  id: string
  date: string
  type: 'task' | 'review' | 'mock' | 'rest'
  refId: string | null
  plannedMinutes: number
  status: 'planned' | 'done' | 'skipped'
  /** Порядок в плане дня: повторения первыми */
  order?: number
  /** Тема, к которой относится пункт (для пункта «найди задачи по теме» refId = null) */
  topicId?: string
}

/** Активность по дням: заходы (метрика «5 дней в неделю») и занятия (стрик) */
export interface Activity {
  date: string
  visited: boolean
  practiced: boolean
}

export interface Settings {
  id: 'settings'
  notifications: boolean
  theme: 'system' | 'light' | 'dark'
  backupReminderDay: Weekday
  /** Когда последний раз делали экспорт (ISO) */
  lastBackupAt?: string | null
  /** Цели на день, минут: олимпиады и ЕГЭ */
  dailyGoals?: { olymp: number; ege: number }
  /** 2: цели переведены на 3 ч + 3 ч (6.12.2026) */
  dailyGoalsRev?: number
}

/** Показанное напоминание, чтобы не дублировать */
export interface SentReminder {
  tag: string
  at: string
}

/** Сохранённый скрипт песочницы (F6) */
export interface Script {
  id: string
  name: string
  code: string
  updatedAt: string
}

/** ЕГЭ: результат пробника, баллы по номерам заданий */
export interface EgeMock {
  id: string
  subject: 'math' | 'inf' | 'rus'
  date: string
  /** номер задания → набранные баллы */
  scores: Record<number, number>
  note: string
}

/** ЕГЭ: отработка одного номера (решил total, верно correct) */
export interface EgePractice {
  id: string
  subject: 'math' | 'inf' | 'rus'
  task: number
  date: string
  total: number
  correct: number
}

/** ЕГЭ: цель и дата экзамена по предмету */
export interface EgeGoal {
  id: 'math' | 'inf' | 'rus'
  target: number
  examDate: string | null
}

export type TimeTrack = 'olymp' | 'ege'

/** Учёт времени занятий. Пока таймер идёт, endedAt = null. */
export interface TimeEntry {
  id: string
  track: TimeTrack
  date: string
  startedAt: string
  endedAt: string | null
  /** для ручных записей и после остановки таймера */
  minutes: number
  label: string
}

/** Академия: ответ на вопрос квиза */
export interface QuizAnswer {
  id: string
  qid: string
  topic: string
  level: 1 | 2 | 3
  date: string
  /** время ответа, ISO */
  at: string
  ok: boolean
  /** откуда: разминка, тема, экзамен, повторение */
  mode: 'warmup' | 'topic' | 'exam' | 'review'
  /** секунд на ответ */
  sec?: number
}

/** Академия: карточка интервального повторения вопроса (ящики Лайтнера 1–5) */
export interface QuizCard {
  qid: string
  topic: string
  box: number
  due: string
}

/** Академия: сертификат по теме и уровню */
export interface Certificate {
  /** `${topic}-${level}` */
  id: string
  topic: string
  level: 1 | 2 | 3
  date: string
  score: number
  total: number
}

/** Академия: прочитанная глава учебника */
export interface ChapterRead {
  /** `${book}/${chapter}` */
  id: string
  date: string
}

/** Академия: задача на логику */
export interface LogicSolved {
  /** id задачи */
  id: string
  date: string
  ok: boolean
  hint: boolean
}

/** решение задачи с кодом в Академии */
export interface CodeSolution {
  /** id задачи */
  id: string
  code: string
  solved: boolean
  /** сколько тестов прошло в последней проверке */
  passed: number
  attempts: number
  date: string
}
