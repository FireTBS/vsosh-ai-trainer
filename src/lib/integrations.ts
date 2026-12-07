// Интеграции без своего сервера: открытый API Codeforces, CSV для Google Таблиц, портфолио в Markdown для GitHub.
import type { CodeSolution, EgePractice, QuizAnswer, TimeEntry, Certificate } from '../db/types'
import { toCSV } from './csv'

// ── Codeforces ───────────────────────────────────────────────────────────────
export interface CfProblem { contestId?: number; index: string; name: string; rating?: number; tags: string[] }
export interface CfSubmission { creationTimeSeconds: number; verdict?: string; problem: CfProblem }
export interface CfUser { handle: string; rating?: number; maxRating?: number; rank?: string; maxRank?: string }

const CF = 'https://codeforces.com/api/'

async function cf<T>(method: string, params: Record<string, string | number>): Promise<T> {
  const q = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))
  let res: Response
  try { res = await fetch(`${CF}${method}?${q}`) } catch { throw new Error('Нет связи с Codeforces. Проверь интернет.') }
  const j = await res.json().catch(() => null) as { status?: string; comment?: string; result?: T } | null
  if (!j || j.status !== 'OK') throw new Error(j?.comment?.includes('not found') ? 'Такого хэндла нет на Codeforces.' : `Codeforces ответил ошибкой: ${j?.comment ?? res.status}`)
  return j.result as T
}

export const cfUser = async (handle: string) => (await cf<CfUser[]>('user.info', { handles: handle }))[0]
export const cfSubmissions = (handle: string) => cf<CfSubmission[]>('user.status', { handle, from: 1, count: 2000 })
export const cfProblems = async () => (await cf<{ problems: CfProblem[] }>('problemset.problems', {})).problems

export const problemKey = (p: CfProblem) => `${p.contestId ?? 0}${p.index}`
export const problemUrl = (p: CfProblem) => `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`

export interface CfStats {
  solved: number
  attempted: number
  byRating: [number, number][]
  tags: [string, number][]
  lastWeek: number
  days: number
  solvedKeys: Set<string>
}

/** статистика по посылкам: решённые задачи (первая OK), по рейтингу и тегам, активность за неделю */
export function cfStats(subs: CfSubmission[], now = Date.now()): CfStats {
  const ok = new Map<string, CfSubmission>()
  const tried = new Set<string>()
  for (const s of subs) {
    const k = problemKey(s.problem)
    tried.add(k)
    if (s.verdict === 'OK') {
      const prev = ok.get(k)
      if (!prev || s.creationTimeSeconds < prev.creationTimeSeconds) ok.set(k, s)
    }
  }
  const rating = new Map<number, number>()
  const tags = new Map<string, number>()
  const week = now / 1000 - 7 * 86400
  const days = new Set<string>()
  let lastWeek = 0
  for (const s of ok.values()) {
    const r = s.problem.rating ?? 0
    rating.set(r, (rating.get(r) ?? 0) + 1)
    for (const t of s.problem.tags) tags.set(t, (tags.get(t) ?? 0) + 1)
    if (s.creationTimeSeconds >= week) lastWeek++
    days.add(new Date(s.creationTimeSeconds * 1000).toISOString().slice(0, 10))
  }
  return {
    solved: ok.size,
    attempted: tried.size,
    byRating: [...rating].sort((a, b) => a[0] - b[0]),
    tags: [...tags].sort((a, b) => b[1] - a[1]),
    lastWeek,
    days: days.size,
    solvedKeys: new Set(ok.keys()),
  }
}

/** задачи на вырост: нерешённые, рейтинг чуть выше текущего, сначала из тегов, которые реже решал */
export function cfRecommend(problems: CfProblem[], st: CfStats, rating: number, n = 6, rand = Math.random): CfProblem[] {
  const lo = Math.max(800, Math.round(rating / 100) * 100), hi = lo + 300
  const weak = new Set(['dp', 'graphs', 'math', 'greedy', 'binary search', 'implementation', 'constructive algorithms', 'sortings']
    .filter((t) => (st.tags.find((x) => x[0] === t)?.[1] ?? 0) < 10))
  const pool = problems.filter((p) => p.contestId && p.rating && p.rating >= lo && p.rating <= hi && !st.solvedKeys.has(problemKey(p)))
  const score = (p: CfProblem) => (p.tags.some((t) => weak.has(t)) ? 0 : 1) + rand()
  return pool.map((p) => [score(p), p] as const).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1])
}

// ── Google Таблицы: CSV ──────────────────────────────────────────────────────
/** одна строка на день: часы олимпиады и ЕГЭ, вопросы, задачи с кодом, номера ЕГЭ */
export function dailyCSV(time: TimeEntry[], answers: QuizAnswer[], practice: EgePractice[], codes: CodeSolution[]): string {
  const days = new Map<string, { olymp: number; ege: number; q: number; qok: number; code: number; egeTasks: number; egeOk: number }>()
  const row = (d: string) => {
    let r = days.get(d)
    if (!r) days.set(d, (r = { olymp: 0, ege: 0, q: 0, qok: 0, code: 0, egeTasks: 0, egeOk: 0 }))
    return r
  }
  for (const t of time) row(t.date)[t.track] += t.minutes
  for (const a of answers) { const r = row(a.date); r.q++; if (a.ok) r.qok++ }
  for (const p of practice) { const r = row(p.date); r.egeTasks += p.total; r.egeOk += p.correct }
  for (const c of codes) if (c.solved) row(c.date).code++
  const rows: (string | number)[][] = [['Дата', 'Олимпиада, ч', 'ЕГЭ, ч', 'Вопросов', 'Верно', 'Точность, %', 'Задач с кодом решено', 'Заданий ЕГЭ', 'ЕГЭ верно']]
  for (const [d, r] of [...days].sort((a, b) => a[0].localeCompare(b[0]))) {
    rows.push([d, +(r.olymp / 60).toFixed(2), +(r.ege / 60).toFixed(2), r.q, r.qok, r.q ? Math.round((100 * r.qok) / r.q) : '', r.code, r.egeTasks, r.egeOk])
  }
  return toCSV(rows)
}

// ── GitHub: портфолио ────────────────────────────────────────────────────────
export interface PortfolioInput {
  name: string
  today: string
  certs: Certificate[]
  topicTitle: (id: string) => string
  codes: CodeSolution[]
  codeTitle: (id: string) => string
  answers: QuizAnswer[]
  hours: { olymp: number; ege: number }
  tours: { date: string; score: number; max: number }[]
  arena: { title: string; metric: string; best: number; medal: string }[]
  cf?: { handle: string; rating?: number; maxRating?: number; solved: number }
}

const LV = ['', 'Новичок', 'Средний', 'Профи']

export function portfolioMd(p: PortfolioInput): string {
  const ok = p.answers.filter((a) => a.ok).length
  const solved = p.codes.filter((c) => c.solved)
  const L: string[] = [
    `# ${p.name}: подготовка к ВсОШ по искусственному интеллекту`,
    '',
    `Обновлено ${p.today.split('-').reverse().join('.')}. Отчёт собран в приложении «ВсОШ-ИИ Тренер».`,
    '',
    '## Коротко',
    '',
    `- Часов подготовки к олимпиаде: **${p.hours.olymp.toFixed(1)}**, к ЕГЭ: **${p.hours.ege.toFixed(1)}**`,
    `- Ответов на вопросы по ML и Python: **${p.answers.length}**, верно ${p.answers.length ? Math.round((100 * ok) / p.answers.length) : 0}%`,
    `- Задач с кодом решено: **${solved.length}**`,
  ]
  if (p.cf) L.push(`- Codeforces [${p.cf.handle}](https://codeforces.com/profile/${p.cf.handle}): рейтинг ${p.cf.rating ?? '—'} (макс. ${p.cf.maxRating ?? '—'}), решено ${p.cf.solved}`)
  if (p.certs.length) {
    L.push('', '## Сертификаты по темам', '', '| Тема | Уровень | Результат | Дата |', '|---|---|---|---|')
    for (const c of [...p.certs].sort((a, b) => b.level - a.level || a.topic.localeCompare(b.topic))) L.push(`| ${p.topicTitle(c.topic)} | ${LV[c.level]} | ${c.score}/${c.total} | ${c.date} |`)
  }
  if (p.arena.length) {
    L.push('', '## Соревнования по анализу данных (Арена)', '', '| Задача | Метрика | Лучший результат |', '|---|---|---|')
    for (const a of p.arena) L.push(`| ${a.title} | ${a.metric} | ${a.best.toFixed(4)} ${a.medal} |`)
  }
  if (p.tours.length) {
    L.push('', '## Пробные туры', '')
    for (const t of p.tours.slice(0, 10)) L.push(`- ${t.date}: ${t.score} из ${t.max}`)
  }
  if (solved.length) {
    L.push('', '## Решённые задачи с кодом', '')
    for (const c of solved) L.push(`- ${p.codeTitle(c.id)}`)
  }
  return L.join('\n') + '\n'
}
