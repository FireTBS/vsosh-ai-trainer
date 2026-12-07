// Экспресс-пробник ЕГЭ: первая часть из генераторов тренажёра, по одной задаче на номер, на время.
// Номера, которых нет среди генераторов, в пробник не входят — честно показываем, что проверено.
import { checkAnswer, type Question } from './academy'

export type MockSubject = 'math' | 'inf'

/** номер задания ЕГЭ → виды генераторов, которые ему соответствуют */
export const MOCK_MAP: Record<MockSubject, { n: number; kinds: string[]; max: number }[]> = {
  math: [
    { n: 1, kinds: ['em-pyth', 'em-inscribed'], max: 1 },
    { n: 2, kinds: ['em-vectors'], max: 1 },
    { n: 3, kinds: ['em-cube', 'em-cylinder'], max: 1 },
    { n: 4, kinds: ['em-tickets', 'em-dice'], max: 1 },
    { n: 5, kinds: ['em-shooter', 'em-atleast', 'em-factory', 'em-pair'], max: 1 },
    { n: 6, kinds: ['em-expeq', 'em-logeq', 'em-sqrteq'], max: 1 },
    { n: 7, kinds: ['em-log', 'em-powers', 'em-trig'], max: 1 },
    { n: 8, kinds: ['em-deriv'], max: 1 },
    { n: 9, kinds: ['em-applied'], max: 1 },
    { n: 10, kinds: ['em-motion', 'em-percent', 'em-progr', 'em-work'], max: 1 },
    { n: 11, kinds: ['em-line'], max: 1 },
    { n: 12, kinds: ['em-extremum'], max: 1 },
    { n: 16, kinds: ['em-credit-diff', 'em-annuity2'], max: 2 },
  ],
  inf: [
    { n: 2, kinds: ['ei-truth'], max: 1 },
    { n: 4, kinds: ['ei-fano'], max: 1 },
    { n: 5, kinds: ['ei-automaton'], max: 1 },
    { n: 6, kinds: ['ei-turtle'], max: 1 },
    { n: 7, kinds: ['ei-image', 'ei-sound'], max: 1 },
    { n: 8, kinds: ['ei-words'], max: 1 },
    { n: 11, kinds: ['ei-password'], max: 1 },
    { n: 12, kinds: ['ei-editor'], max: 1 },
    { n: 13, kinds: ['ei-mask'], max: 1 },
    { n: 14, kinds: ['ei-base', 'ei-ones'], max: 1 },
    { n: 15, kinds: ['ei-segments'], max: 1 },
    { n: 16, kinds: ['ei-recur'], max: 1 },
    { n: 19, kinds: ['ei-game'], max: 1 },
    { n: 23, kinds: ['ei-programs'], max: 1 },
  ],
}

export const MOCK_MINUTES: Record<MockSubject, number> = { math: 90, inf: 60 }

export interface MockItem { n: number; qid: string; max: number }
export interface MockState {
  subject: MockSubject
  startedAt: number
  minutes: number
  items: MockItem[]
  answers: Record<string, string>
  finishedAt?: number
}

const kindOf = (id: string) => id.replace(/^gen-/, '').replace(/-\d+$/, '')

/** собрать вариант: по одной задаче на номер, случайный вид и случайный вариант */
export function buildMock(bank: Question[], subject: MockSubject, rand: () => number = Math.random): MockItem[] {
  const byKind = new Map<string, Question[]>()
  for (const q of bank) {
    if (!q.id.startsWith('gen-')) continue
    const k = kindOf(q.id)
    const arr = byKind.get(k)
    if (arr) arr.push(q)
    else byKind.set(k, [q])
  }
  const items: MockItem[] = []
  for (const slot of MOCK_MAP[subject]) {
    const kinds = slot.kinds.filter((k) => byKind.has(k))
    if (!kinds.length) continue
    const pool = byKind.get(kinds[Math.floor(rand() * kinds.length)])!
    items.push({ n: slot.n, qid: pool[Math.floor(rand() * pool.length)].id, max: slot.max })
  }
  return items
}

export function scoreMock(m: MockState, bank: Question[]) {
  const byId = new Map(bank.map((q) => [q.id, q]))
  let got = 0, max = 0
  const per = m.items.map((it) => {
    const q = byId.get(it.qid)
    const a = m.answers[it.qid]
    const ok = !!q && a !== undefined && a.trim() !== '' && checkAnswer(q, a)
    max += it.max
    if (ok) got += it.max
    return { ...it, ok, given: a }
  })
  return { got, max, per }
}

const KEY = 'ege-mock'
const HIST = 'ege-mock-history'
export interface MockResult { subject: MockSubject; date: string; got: number; max: number; usedMin: number; wrong: number[] }

export function getMock(): MockState | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') } catch { return null }
}
export function setMock(m: MockState | null) {
  try { if (m) localStorage.setItem(KEY, JSON.stringify(m)); else localStorage.removeItem(KEY) } catch { /* нет хранилища */ }
  window.dispatchEvent(new Event('ege-mock-change'))
}
export function mockHistory(): MockResult[] {
  try { return JSON.parse(localStorage.getItem(HIST) ?? '[]') } catch { return [] }
}
export function pushMockHistory(r: MockResult) {
  try { localStorage.setItem(HIST, JSON.stringify([r, ...mockHistory()].slice(0, 50))) } catch { /* нет хранилища */ }
}
