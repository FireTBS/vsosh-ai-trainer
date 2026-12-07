// Пробный тур «как район СПб»: 9 задач A–I по 100 баллов — задачи с кодом, задачи «только ответ» и анализ CSV.
// Формат взят с тура 4.12.2025: часть задач сдаётся программой, часть — числом в файле, одна — по двум CSV.
// Разборы и решения закрыты до конца тура. Состояние живёт в localStorage и переживает перезапуск.
import type { Question } from './academy'
import { checkAnswer } from './academy'
import type { CodeTask } from '../data/academy/codeTypes'
import { csvCorrect, makeCsvTask } from './csvTask'

export type DistrictKind = 'code' | 'answer' | 'csv'
export interface DistrictItem {
  letter: string
  kind: DistrictKind
  /** id задачи с кодом или вопроса банка; для csv — seed */
  ref: string
  /** подпись типа для списка */
  label: string
}
export interface DistrictState {
  startedAt: string
  minutes: number
  items: DistrictItem[]
  answers: Record<string, string>
  code: Record<string, { passed: number; total: number }>
  finishedAt?: string
}
export interface DistrictResult {
  date: string
  minutes: number
  usedMin: number
  per: { letter: string; kind: DistrictKind; points: number }[]
  score: number
  max: number
}

const KEY = 'district-tour'
const HIST = 'district-tours'
function read<T>(key: string, def: T): T {
  try { const s = localStorage.getItem(key); return s ? (JSON.parse(s) as T) : def } catch { return def }
}
function write(key: string, v: unknown) {
  try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)) } catch { /* нет хранилища */ }
  window.dispatchEvent(new Event('district-change'))
}
export const getDistrict = () => read<DistrictState | null>(KEY, null)
export const setDistrict = (t: DistrictState | null) => write(KEY, t)
export const districtHistory = () => read<DistrictResult[]>(HIST, [])
export const districtLeft = (t: DistrictState, now = Date.now()) => new Date(t.startedAt).getTime() + t.minutes * 60_000 - now

/** задача с кодом входит в идущий тур: решение и подсказки скрыты, лучший результат засчитывается */
export function districtHas(codeId: string, now = Date.now()) {
  const t = getDistrict()
  return !!t && !t.finishedAt && districtLeft(t, now) > 0 && t.items.some((i) => i.kind === 'code' && i.ref === codeId)
}
export function recordDistrictCode(codeId: string, passed: number, total: number) {
  const t = getDistrict()
  if (!t || !districtHas(codeId)) return
  const old = t.code[codeId]
  if (!old || passed > old.passed) setDistrict({ ...t, code: { ...t.code, [codeId]: { passed, total } } })
}

const kindOf = (id: string) => id.replace(/^gen-/, '').replace(/-\d+$/, '')
/** Типы задач «только ответ», как C и D района: вероятность, линал/оптимизация, метрики и модели. */
export const ANSWER_SLOTS: { label: string; kinds: string[] }[] = [
  { label: 'вероятность', kinds: ['tree-expect', 'expect', 'bayes', 'hyper', 'comb'] },
  { label: 'математика ML', kinds: ['det', 'matvec', 'sq-min', 'const-mae', 'const-mse', 'gd-steps', 'ml-ridge-step'] },
  { label: 'метрики и модели', kinds: ['auc-pairs', 'cm-f1', 'cm-bacc', 'ml-logloss', 'ml-infogain', 'ml-entropy', 'gini', 'ml-kmeans', 'boost'] },
]
const isPast = (id: string) => /^(spb25|msk25)-/.test(id)

function shuffle<T>(a: T[], rnd: () => number): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
  return r
}

/**
 * Состав: A код (новичок), B–D только ответ, E код (новичок), F код (средний, математика/ML), G код (средний, алгоритмы),
 * H код (профи), I анализ CSV. Сначала нерешённые задачи; задачи прошлых туров и КЕГЭ не берём — их решают отдельно.
 */
export function buildDistrict(bank: Question[], tasks: CodeTask[], solved: Set<string>, minutes: number, rnd = Math.random): DistrictState {
  const pool = tasks.filter((t) => !isPast(t.id) && t.topic !== 'ege-inf')
  const used = new Set<string>()
  const pickCode = (f: (t: CodeTask) => boolean) => {
    const c = pool.filter((t) => f(t) && !used.has(t.id))
    const order = [...shuffle(c.filter((t) => !solved.has(t.id)), rnd), ...shuffle(c.filter((t) => solved.has(t.id)), rnd)]
    const t = order[0] ?? shuffle(pool.filter((x) => !used.has(x.id)), rnd)[0]
    used.add(t.id)
    return t.id
  }
  const pickAnswer = (kinds: string[]) => {
    const c = bank.filter((q) => q.id.startsWith('gen-') && !q.opts && Array.isArray(q.ans) && kinds.includes(kindOf(q.id)) && !used.has(q.id))
    const q = c[Math.floor(rnd() * c.length)]
    used.add(q.id)
    return q.id
  }
  const items: DistrictItem[] = [
    { letter: 'A', kind: 'code', ref: pickCode((t) => t.level === 1), label: 'код' },
    { letter: 'B', kind: 'answer', ref: pickAnswer(ANSWER_SLOTS[0].kinds), label: 'ответ · ' + ANSWER_SLOTS[0].label },
    { letter: 'C', kind: 'answer', ref: pickAnswer(ANSWER_SLOTS[1].kinds), label: 'ответ · ' + ANSWER_SLOTS[1].label },
    { letter: 'D', kind: 'answer', ref: pickAnswer(ANSWER_SLOTS[2].kinds), label: 'ответ · ' + ANSWER_SLOTS[2].label },
    { letter: 'E', kind: 'code', ref: pickCode((t) => t.level === 1), label: 'код' },
    { letter: 'F', kind: 'code', ref: pickCode((t) => t.level === 2 && ['math', 'lin', 'val', 'unsup', 'trees', 'dl', 'nlp', 'prep', 'pd'].includes(t.topic)), label: 'код · ML и математика' },
    { letter: 'G', kind: 'code', ref: pickCode((t) => t.level === 2 && ['algo', 'py'].includes(t.topic)), label: 'код · алгоритмы' },
    { letter: 'H', kind: 'code', ref: pickCode((t) => t.level === 3), label: 'код · сложная' },
    { letter: 'I', kind: 'csv', ref: String(Math.floor(rnd() * 1e6)), label: 'анализ CSV' },
  ]
  return { startedAt: new Date().toISOString(), minutes, items, answers: {}, code: {} }
}

/** баллы за задачу из 100 */
export function itemPoints(it: DistrictItem, t: DistrictState, byId: Map<string, Question>): number {
  if (it.kind === 'code') {
    const c = t.code[it.ref]
    return c ? Math.round((100 * c.passed) / c.total) : 0
  }
  const a = (t.answers[it.letter] ?? '').trim()
  if (!a) return 0
  if (it.kind === 'answer') {
    const q = byId.get(it.ref)
    return q && checkAnswer(q, a) ? 100 : 0
  }
  const task = makeCsvTask(Number(it.ref))
  return Math.round((100 * csvCorrect(task, a)) / task.answer.length)
}

export function scoreDistrict(t: DistrictState, bank: Question[]): DistrictResult {
  const byId = new Map(bank.map((q) => [q.id, q]))
  const per = t.items.map((it) => ({ letter: it.letter, kind: it.kind, points: itemPoints(it, t, byId) }))
  const end = t.finishedAt ? new Date(t.finishedAt).getTime() : Date.now()
  const usedMin = Math.min(t.minutes, Math.round((end - new Date(t.startedAt).getTime()) / 60_000))
  return { date: t.startedAt.slice(0, 10), minutes: t.minutes, usedMin, per, score: per.reduce((s, p) => s + p.points, 0), max: 100 * t.items.length }
}

export function finishDistrict(bank: Question[]): DistrictResult | null {
  const t = getDistrict()
  if (!t || t.finishedAt) return null
  const done = { ...t, finishedAt: new Date(Math.min(Date.now(), new Date(t.startedAt).getTime() + t.minutes * 60_000)).toISOString() }
  const r = scoreDistrict(done, bank)
  setDistrict(done)
  write(HIST, [r, ...districtHistory()].slice(0, 50))
  return r
}
