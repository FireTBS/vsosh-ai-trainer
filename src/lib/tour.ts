// Пробный тур Академии: таймер, вопросы без разборов и задачи с кодом, итог по 100 баллов за часть.
// Состояние живёт в localStorage: тур переживает перезапуск приложения.
import type { Question } from './academy'
import type { CodeTask } from '../data/academy/codeTypes'
import { checkAnswer } from './academy'

export interface TourState {
  startedAt: string
  minutes: number
  qids: string[]
  codeIds: string[]
  answers: Record<string, number | string>
  /** лучший результат по задаче: сколько тестов прошло */
  code: Record<string, { passed: number; total: number }>
  finishedAt?: string
}

export interface TourResult {
  date: string
  minutes: number
  usedMin: number
  quiz: [number, number]
  code: { id: string; passed: number; total: number }[]
  score: number
  max: number
}

const KEY = 'academy-tour'
const HIST = 'academy-tours'

function read<T>(key: string, def: T): T {
  try { const s = localStorage.getItem(key); return s ? (JSON.parse(s) as T) : def } catch { return def }
}
function write(key: string, v: unknown) {
  try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)) } catch { /* нет хранилища */ }
  window.dispatchEvent(new Event('tour-change'))
}

export const getTour = () => read<TourState | null>(KEY, null)
export const setTour = (t: TourState | null) => write(KEY, t)
export const tourHistory = () => read<TourResult[]>(HIST, [])

export const remainingMs = (t: TourState, now = Date.now()) => new Date(t.startedAt).getTime() + t.minutes * 60_000 - now

/** тур идёт и задача в нём: результат проверки засчитывается в тур */
export function tourHas(id: string, now = Date.now()) {
  const t = getTour()
  return !!t && !t.finishedAt && remainingMs(t, now) > 0 && t.codeIds.includes(id)
}

export function recordTourCode(id: string, passed: number, total: number) {
  const t = getTour()
  if (!t || !tourHas(id)) return
  const old = t.code[id]
  if (!old || passed > old.passed) setTour({ ...t, code: { ...t.code, [id]: { passed, total } } })
}

function shuffle<T>(a: T[], rnd: () => number): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
  return r
}

/** Состав тура: вопросы уровня 2–3 из разных тем (в основном рукописные) и задачи с кодом, сначала нерешённые. */
export function buildTour(bank: Question[], tasks: CodeTask[], solved: Set<string>, minutes: number, nQ = 12, nCode = 3, rnd = Math.random): TourState {
  const hard = bank.filter((q) => q.level >= 2)
  const hand = shuffle(hard.filter((q) => !q.id.startsWith('gen-')), rnd)
  const gen = shuffle(hard.filter((q) => q.id.startsWith('gen-')), rnd)
  const picked: Question[] = []
  const topics = new Map<string, number>()
  const take = (pool: Question[], n: number) => {
    for (const q of pool) {
      if (picked.length >= n) break
      if ((topics.get(q.topic) ?? 0) >= 2 || picked.includes(q)) continue
      picked.push(q)
      topics.set(q.topic, (topics.get(q.topic) ?? 0) + 1)
    }
  }
  take(hand, Math.round(nQ * 0.7))
  take(gen, nQ)
  take(hand, nQ)
  const codes = [...shuffle(tasks.filter((t) => !solved.has(t.id)), rnd), ...shuffle(tasks.filter((t) => solved.has(t.id)), rnd)]
    .slice(0, nCode).sort((a, b) => a.level - b.level)
  return { startedAt: new Date().toISOString(), minutes, qids: shuffle(picked, rnd).map((q) => q.id), codeIds: codes.map((t) => t.id), answers: {}, code: {} }
}

export function scoreTour(t: TourState, bank: Question[]): TourResult {
  const byId = new Map(bank.map((q) => [q.id, q]))
  const right = t.qids.filter((id) => { const q = byId.get(id); const a = t.answers[id]; return q && a !== undefined && checkAnswer(q, a) }).length
  const code = t.codeIds.map((id) => ({ id, passed: t.code[id]?.passed ?? 0, total: t.code[id]?.total ?? 1 }))
  const quizScore = t.qids.length ? Math.round((100 * right) / t.qids.length) : 0
  const codeScore = code.reduce((a, c) => a + Math.round((100 * c.passed) / c.total), 0)
  const end = t.finishedAt ? new Date(t.finishedAt).getTime() : Date.now()
  const usedMin = Math.min(t.minutes, Math.round((end - new Date(t.startedAt).getTime()) / 60_000))
  return { date: t.startedAt.slice(0, 10), minutes: t.minutes, usedMin, quiz: [right, t.qids.length], code, score: quizScore + codeScore, max: 100 * (1 + code.length) }
}

export function finishTour(bank: Question[]): TourResult | null {
  const t = getTour()
  if (!t) return null
  const done = { ...t, finishedAt: t.finishedAt ?? new Date(Math.min(Date.now(), new Date(t.startedAt).getTime() + t.minutes * 60_000)).toISOString() }
  const r = scoreTour(done, bank)
  setTour(done)
  write(HIST, [r, ...tourHistory()].slice(0, 50))
  return r
}
