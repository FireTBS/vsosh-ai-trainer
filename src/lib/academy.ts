// Академия: квизы с адаптивным подбором (рейтинг Эло по темам), интервальные повторения (Лайтнер),
// сертификаты, опыт и ежедневное задание. Всё считается на телефоне по истории ответов.
import type { Certificate, ChapterRead, CodeSolution, LogicSolved, QuizAnswer, QuizCard } from '../db/types'
import { addDays } from './leitner'

export type Level = 1 | 2 | 3

export interface Question {
  id: string
  topic: string
  level: Level
  /** условие, markdown с формулами */
  q: string
  /** код Python к вопросу (показывается блоком) */
  code?: string
  /** варианты ответа; если нет — ответ вводится */
  opts?: string[]
  /** номер верного варианта или список принимаемых ответов при вводе */
  ans: number | string[]
  /** подробное объяснение, markdown */
  why: string
  /** не перемешивать варианты (например, «все перечисленные») */
  fixed?: boolean
  /** варианты — это возможные выводы кода; при сборке код запускается и сверяется с верным вариантом */
  out?: boolean
  /** почему каждый вариант неверен (по номеру варианта); для верного можно оставить пустую строку */
  optWhy?: string[]
  /** допуск для числового ответа (например, 0.005 при «округлите до сотых») */
  tol?: number
}

export interface QuizTopic {
  id: string
  title: string
  icon: string
  group: 'ml' | 'py' | 'math' | 'algo' | 'ege'
  /** коротко, что внутри */
  about: string
}

export const LEVEL_NAME: Record<Level, string> = { 1: 'Новичок', 2: 'Средний', 3: 'Профи' }
export const LEVEL_ICON: Record<Level, string> = { 1: '🥉', 2: '🥈', 3: '🥇' }

// ── Рейтинг Эло ──────────────────────────────────────────────────────────────────
// У темы рейтинг ученика (старт 1000), у вопроса сложность по уровню. Верный ответ на сложный
// вопрос поднимает рейтинг сильнее, ошибка на лёгком — сильнее роняет.
export const START_RATING = 1000
const DIFF: Record<Level, number> = { 1: 900, 2: 1100, 3: 1300 }
const K = 32

export const expected = (rating: number, level: Level) => 1 / (1 + 10 ** ((DIFF[level] - rating) / 400))

export interface TopicSkill {
  rating: number
  answers: number
  correct: number
  /** верных из последних 20 */
  recent: number
  recentTotal: number
}

export function topicSkills(answers: QuizAnswer[]): Map<string, TopicSkill> {
  const sorted = [...answers].sort((a, b) => a.at.localeCompare(b.at))
  const m = new Map<string, TopicSkill & { last: boolean[] }>()
  for (const a of sorted) {
    const s = m.get(a.topic) ?? { rating: START_RATING, answers: 0, correct: 0, recent: 0, recentTotal: 0, last: [] }
    s.rating += K * ((a.ok ? 1 : 0) - expected(s.rating, a.level))
    s.answers++
    if (a.ok) s.correct++
    s.last.push(a.ok)
    if (s.last.length > 20) s.last.shift()
    m.set(a.topic, s)
  }
  const out = new Map<string, TopicSkill>()
  for (const [k, s] of m) out.set(k, { rating: Math.round(s.rating), answers: s.answers, correct: s.correct, recent: s.last.filter(Boolean).length, recentTotal: s.last.length })
  return out
}

/** Уровень по рейтингу: до 1050 новичок, до 1250 средний, дальше профи. */
export const levelOfRating = (r: number): Level => (r < 1050 ? 1 : r < 1250 ? 2 : 3)

// ── Подбор вопросов ─────────────────────────────────────────────────────────────

function shuffle<T>(xs: T[], rnd: () => number): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export interface PickInput {
  questions: Question[]
  answers: QuizAnswer[]
  cards: QuizCard[]
  today: string
  n: number
  /** только эта тема */
  topic?: string
  rnd?: () => number
}

/**
 * Разминка и тренировка темы.
 * 1) до трети — вопросы, где были ошибки и подошёл срок повторения;
 * 2) остальное — из слабых тем (по рейтингу и числу ответов), сложность ближе всего к уровню ученика
 *    чуть выше текущего (зона ближайшего развития); сначала новые вопросы, потом давно не виденные.
 */
export function pickQuestions({ questions, answers, cards, today, n, topic, rnd = Math.random }: PickInput): Question[] {
  const pool = topic ? questions.filter((q) => q.topic === topic) : questions
  const byId = new Map(pool.map((q) => [q.id, q]))
  const out: Question[] = []
  const used = new Set<string>()
  const take = (q: Question) => { out.push(q); used.add(q.id) }

  const due = shuffle(cards.filter((c) => c.due <= today && byId.has(c.qid)), rnd).sort((a, b) => a.box - b.box)
  for (const c of due.slice(0, Math.ceil(n / 3))) take(byId.get(c.qid)!)

  const skills = topicSkills(answers)
  const lastSeen = new Map<string, string>()
  for (const a of answers) if ((lastSeen.get(a.qid) ?? '') < a.at) lastSeen.set(a.qid, a.at)
  const topics = [...new Set(pool.map((q) => q.topic))]
  // вес темы: слабее рейтинг и меньше ответов — чаще
  const weight = (t: string) => {
    const s = skills.get(t)
    const r = s?.rating ?? START_RATING
    return Math.max(0.3, (1400 - r) / 400) * (s && s.answers > 30 ? 1 : 1.5)
  }
  let guard = 0
  while (out.length < n && guard++ < 500) {
    const total = topics.reduce((a, t) => a + weight(t), 0)
    let x = rnd() * total
    let t = topics[0]
    for (const tt of topics) { x -= weight(tt); if (x <= 0) { t = tt; break } }
    const r = skills.get(t)?.rating ?? START_RATING
    const target = r + 60
    const cands = pool.filter((q) => q.topic === t && !used.has(q.id))
    if (!cands.length) { topics.splice(topics.indexOf(t), 1); if (!topics.length) break; continue }
    const score = (q: Question) => Math.abs(DIFF[q.level] - target) + (lastSeen.has(q.id) ? 150 : 0) + rnd() * 60 - (lastSeen.get(q.id) ? 0 : 0)
    const best = [...cands].sort((a, b) => score(a) - score(b) || (lastSeen.get(a.id) ?? '').localeCompare(lastSeen.get(b.id) ?? ''))[0]
    take(best)
  }
  return shuffle(out, rnd)
}

/** Экзамен на сертификат: вопросы уровня темы, по 12 (или все, если их меньше). */
export const EXAM_SIZE = 12
export const EXAM_PASS = 0.8
export function examQuestions(questions: Question[], topic: string, level: Level, rnd = Math.random): Question[] {
  return shuffle(questions.filter((q) => q.topic === topic && q.level === level), rnd).slice(0, EXAM_SIZE)
}
export const examPassed = (score: number, total: number) => total > 0 && score / total >= EXAM_PASS

// ── Интервальные повторения ─────────────────────────────────────────────────────
const INTERVALS = [1, 2, 4, 8, 16]

/** Ошибка — карточка в ящик 1 на завтра; верный ответ двигает её дальше; после ящика 5 карточка уходит. */
export function nextCard(card: QuizCard | undefined, q: Question, ok: boolean, today: string): QuizCard | null {
  if (!ok) return { qid: q.id, topic: q.topic, box: 1, due: addDays(today, 1) }
  if (!card) return null
  if (card.box >= INTERVALS.length) return null
  const box = card.box + 1
  return { ...card, box, due: addDays(today, INTERVALS[box - 1]) }
}

// ── Проверка ответа ─────────────────────────────────────────────────────────────
export const normAnswer = (s: string) => s.trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').replace(/,(?=\d)/g, '.').replace(/^["'`]|["'`]$/g, '')

/** Число из строки: «0.75», «0,75», «3/4», «-2» */
export function parseNum(s: string): number {
  const t = normAnswer(s)
  const m = t.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/)
  if (m) return Number(m[1]) / Number(m[2])
  return t === '' ? NaN : Number(t)
}

export function checkAnswer(q: Question, given: number | string): boolean {
  if (typeof q.ans === 'number') return given === q.ans
  const g = normAnswer(String(given))
  const gn = parseNum(String(given))
  return q.ans.some((a) => {
    const r = normAnswer(a)
    if (g === r) return true
    const rn = parseNum(a)
    return !Number.isNaN(gn) && !Number.isNaN(rn) && Math.abs(gn - rn) <= (q.tol ?? 1e-9)
  })
}

// ── Опыт, уровень игрока, ежедневное задание, серия ───────────────────────────────
export const XP = { answer: (l: Level) => 4 + 3 * l, logic: 25, logicHint: 12, chapter: 20, code: 40, cert: (l: Level) => 60 + 40 * l }

export function totalXp(answers: QuizAnswer[], logic: LogicSolved[], reads: ChapterRead[], certs: Certificate[], codes: CodeSolution[] = []): number {
  return answers.reduce((a, x) => a + (x.ok ? XP.answer(x.level) : 1), 0)
    + logic.reduce((a, x) => a + (x.ok ? (x.hint ? XP.logicHint : XP.logic) : 2), 0)
    + reads.length * XP.chapter
    + certs.reduce((a, c) => a + XP.cert(c.level), 0)
    + codes.filter((c) => c.solved).length * XP.code
}

/** Уровень игрока: 1 → 2 за 100 опыта, дальше каждый следующий дороже. */
export function playerLevel(xp: number): { level: number; from: number; to: number } {
  let level = 1
  let need = 100
  let from = 0
  while (xp >= from + need) { from += need; level++; need = Math.round(need * 1.25) }
  return { level, from, to: from + need }
}

export const PLAYER_TITLES = ['Стажёр', 'Джун', 'Мидл', 'Сеньор', 'Лид', 'Kaggle Expert', 'Kaggle Master', 'Гроссмейстер', 'Призёр ВсОШ', 'Победитель ВсОШ']
export const playerTitle = (level: number) => PLAYER_TITLES[Math.min(PLAYER_TITLES.length - 1, Math.floor((level - 1) / 3))]

export const DAILY = { answers: 15, logic: 1, chapter: 1 }

export interface DailyState { answers: number; correct: number; logic: boolean; chapter: boolean; done: boolean }
export function dailyState(today: string, answers: QuizAnswer[], logic: LogicSolved[], reads: ChapterRead[]): DailyState {
  const a = answers.filter((x) => x.date === today)
  const l = logic.some((x) => x.date === today)
  const c = reads.some((x) => x.date === today)
  return { answers: a.length, correct: a.filter((x) => x.ok).length, logic: l, chapter: c, done: a.length >= DAILY.answers && l }
}

/** Серия: дни подряд, когда сделано хотя бы 15 вопросов или задача дня (сегодня можно ещё не успеть). */
export function academyStreak(today: string, answers: QuizAnswer[], logic: LogicSolved[]): number {
  const per = new Map<string, number>()
  for (const a of answers) per.set(a.date, (per.get(a.date) ?? 0) + 1)
  const logicDays = new Set(logic.map((l) => l.date))
  const ok = (d: string) => (per.get(d) ?? 0) >= DAILY.answers || logicDays.has(d)
  let d = ok(today) ? today : addDays(today, -1)
  let n = 0
  while (ok(d)) { n++; d = addDays(d, -1) }
  return n
}

// ── Отчёт для разбора ───────────────────────────────────────────────────────────

export function report(today: string, topics: QuizTopic[], questions: Question[], answers: QuizAnswer[], certs: Certificate[], logic: LogicSolved[]): string {
  const skills = topicSkills(answers)
  const week = answers.filter((a) => a.date >= addDays(today, -6))
  const lines = [`Отчёт Академии на ${today}`, `Всего ответов: ${answers.length}, за 7 дней: ${week.length} (верно ${week.filter((a) => a.ok).length}).`, `Задач на логику решено: ${logic.filter((l) => l.ok).length}.`, '', 'Темы (рейтинг, уровень, верно из последних 20):']
  const rows = topics.map((t) => ({ t, s: skills.get(t.id) })).sort((a, b) => (a.s?.rating ?? START_RATING) - (b.s?.rating ?? START_RATING))
  for (const { t, s } of rows) lines.push(`- ${t.title}: ${s ? `${s.rating}, ${LEVEL_NAME[levelOfRating(s.rating)]}, ${s.recent}/${s.recentTotal}` : 'ещё не начата'}`)
  lines.push('', `Сертификаты: ${certs.length ? certs.map((c) => `${topics.find((t) => t.id === c.topic)?.title ?? c.topic} ${LEVEL_NAME[c.level]} (${c.score}/${c.total})`).join('; ') : 'пока нет'}`)
  const wrong = new Map<string, number>()
  for (const a of answers) if (!a.ok) wrong.set(a.qid, (wrong.get(a.qid) ?? 0) + 1)
  const qById = new Map(questions.map((q) => [q.id, q]))
  const worst = [...wrong].sort((a, b) => b[1] - a[1]).slice(0, 10)
  if (worst.length) {
    lines.push('', 'Чаще всего ошибки в вопросах:')
    for (const [id, k] of worst) {
      const q = qById.get(id)
      lines.push(`- [${id}] ×${k}: ${(q?.q ?? '').replace(/\s+/g, ' ').slice(0, 110)}`)
    }
  }
  return lines.join('\n')
}
