// Банк заданий ЕГЭ (математика профиль, информатика, русский). Задания взяты из банка второго
// проекта Евгения (github.com/FireTBS/ege-app) и лежат в APK в папке ege-bank/ (в git их нет).
// В браузерной версии банка нет: раздел «Решать задания» показывает, что банк не установлен.
import { useEffect, useState } from 'react'
import type { EgeSubjectId } from '../data/ege'

export const BANK_DIR = './ege-bank/'

/** Имя файла банка для предмета тренера (в банке информатика называется info). */
export const bankKey = (s: EgeSubjectId) => (s === 'inf' ? 'info' : s)

export interface BankTask {
  id: string
  n: number
  /** задания, написанные вручную: текст с $TeX$ и **жирным** */
  text?: string
  /** импортированные задания: готовый html */
  html?: string
  /** номер текста для русского (texts.json) */
  passage?: string
  group?: string
  code?: string
  img?: string[]
  files?: { path: string; name: string }[]
  opts?: string[]
  /** принимаемые ответы; пусто у заданий второй части */
  ans: string[]
  check?: 'exact' | 'set' | 'pair'
  sol?: string
  hasSol?: 1
  src?: { name: string; url?: string }
}

const cache = new Map<string, Promise<unknown>>()
function getJson<T>(path: string, fallback: T): Promise<T> {
  if (!cache.has(path)) {
    cache.set(path, fetch(BANK_DIR + path).then((r) => {
      if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) return fallback
      return r.json()
    }).catch(() => fallback))
  }
  return cache.get(path) as Promise<T>
}

export const loadTasks = (s: EgeSubjectId) => getJson<BankTask[]>(`${bankKey(s)}.json`, [])
export const loadTexts = () => getJson<Record<string, string>>('texts.json', {})

export async function loadSolution(s: EgeSubjectId, t: BankTask): Promise<string | undefined> {
  if (t.sol) return t.sol
  if (!t.hasSol) return undefined
  const m = await getJson<Record<string, string>>(`sol/${bankKey(s)}-${t.n}.json`, {})
  return m[t.id]
}

/** Есть ли банк в этой сборке (true только в APK, куда его положили при сборке). */
export function useBankAvailable(s: EgeSubjectId): boolean | null {
  const [ok, setOk] = useState<boolean | null>(null)
  useEffect(() => {
    let live = true
    loadTasks(s).then((l) => live && setOk(l.length > 0))
    return () => { live = false }
  }, [s])
  return ok
}

/** Пути картинок и файлов в банке записаны как bank/...: в тренере банк лежит в ege-bank/. */
export const fixPaths = (html: string) => html.replace(/(\s(?:src|href)=["'])bank\//g, `$1${BANK_DIR}`)
export const fixPath = (p: string) => (p.startsWith('bank/') ? BANK_DIR + p.slice(5) : p)

// ── Проверка ответа (правила ФИПИ, как в ЕГЭ Спринте) ──────────────────────────────

const LOOKALIKE: Record<string, string> = { a: 'а', c: 'с', e: 'е', o: 'о', p: 'р', x: 'х', y: 'у' }

/** «Ё» = «е», точка = запятая, латинские буквы-двойники в русском слове = русские. */
export function normalize(s: string): string {
  const v = s.trim().toLowerCase().replace(/ё/g, 'е').replace(/[’‘`ʼ′]/g, "'").replace(/[−–—‐]/g, '-').replace(/\./g, ',').replace(/\s+/g, ' ')
  return /[а-я]/.test(v) ? v.replace(/[aceopxy]/g, (c) => LOOKALIKE[c]) : v
}

const DECIMAL = /^-?\d*,\d+$|^-?\d+$/
const sameNumber = (g: string, r: string) =>
  (g.includes(',') || r.includes(',')) && DECIMAL.test(g) && DECIMAL.test(r) && Number(g.replace(',', '.')) === Number(r.replace(',', '.'))

export function isCorrect(t: BankTask, given: string): boolean {
  if (t.opts) return t.ans.includes(given)
  const g = normalize(given)
  return t.ans.some((a) => {
    const r = normalize(a.replace(/^\s*ИЛИ\s+/i, ''))
    if (t.check === 'set') return [...g.replace(/\D/g, '')].sort().join('') === [...r.replace(/\D/g, '')].sort().join('')
    if (t.check === 'pair') return g.split(/[\s;,&]+/).join(' ') === r.split(/[\s;,&]+/).join(' ')
    const gs = g.replace(/[\s&*]/g, '')
    const rs = r.replace(/[\s&*]/g, '')
    return gs === rs || sameNumber(gs, rs)
  })
}

/**
 * Баллы за ответ. Русский 8 и 22 (2 балла): 1 балл за одну-две ошибки в позициях.
 * Информатика 26 и 27 (2 балла): 1 балл, если верно одно из двух чисел.
 */
export function pointsFor(s: EgeSubjectId, t: BankTask, given: string, max: number): number {
  if (isCorrect(t, given)) return max
  if (max < 2 || t.opts || !given.trim()) return 0
  if (s === 'inf') {
    const g = normalize(given).split(/[\s;&]+/).filter(Boolean)
    return t.ans.some((a) => {
      const r = normalize(a).split(/[\s;&]+/).filter(Boolean)
      return r.length === 2 && g.length === 2 && (g[0] === r[0]) !== (g[1] === r[1])
    }) ? 1 : 0
  }
  if (s === 'rus') {
    const g = normalize(given).replace(/\D/g, '')
    return t.ans.some((a) => {
      const r = normalize(a).replace(/\D/g, '')
      if (!r || g.length > r.length) return false
      const errors = t.check === 'set'
        ? [...new Set(r)].filter((c) => !g.includes(c)).length + [...new Set(g)].filter((c) => !r.includes(c)).length
        : [...r].filter((c, k) => g[k] !== c).length
      return errors >= 1 && errors <= 2
    }) ? 1 : 0
  }
  return 0
}

export const isPart2 = (t: BankTask) => t.ans.length === 0
export const showAns = (a: string) => a.replace(/&/g, ' · ')

/** Решу ЕГЭ отдаёт «0» и чужое решение для ещё не решённых заданий: их ставим в конец. */
export const isUnsolved = (t: BankTask) => t.id.startsWith('sd') && t.ans.length === 1 && t.ans[0] === '0' && !t.sol && !t.hasSol

// ── Какие задания уже решал (хранится на телефоне) ──────────────────────────────────

const SEEN_KEY = 'ege-bank-seen'
function readSeen(): Record<string, 1 | 2> {
  try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}') } catch { return {} }
}
/** 1: решено верно, 2: была ошибка (такие задания повторяются позже) */
export function markSeen(id: string, ok: boolean) {
  try {
    const m = readSeen()
    m[id] = ok ? 1 : 2
    localStorage.setItem(SEEN_KEY, JSON.stringify(m))
  } catch { /* приватный режим: просто не запоминаем */ }
}

/**
 * Следующее задание номера: сначала новые, потом те, где была ошибка, потом остальные;
 * нерешённые на Решу ЕГЭ в самом конце. Внутри группы случайно.
 */
export function pickNext(tasks: BankTask[], n: number, skip: string | null, rnd = Math.random): BankTask | null {
  const seen = readSeen()
  const pool = tasks.filter((t) => t.n === n && t.id !== skip)
  if (!pool.length) return tasks.find((t) => t.n === n) ?? null
  const rank = (t: BankTask) => (isUnsolved(t) ? 3 : seen[t.id] === undefined ? 0 : seen[t.id] === 2 ? 1 : 2)
  const best = Math.min(...pool.map(rank))
  const group = pool.filter((t) => rank(t) === best)
  return group[Math.floor(rnd() * group.length)]
}

export function countByNumber(tasks: BankTask[]): Map<number, { total: number; done: number }> {
  const seen = readSeen()
  const m = new Map<number, { total: number; done: number }>()
  for (const t of tasks) {
    const e = m.get(t.n) ?? { total: 0, done: 0 }
    e.total++
    if (seen[t.id] === 1) e.done++
    m.set(t.n, e)
  }
  return m
}
