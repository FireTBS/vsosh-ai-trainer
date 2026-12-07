// Пробный тур: как на этапе — таймер, без подсказок и разборов, в конце баллы и разбор ошибок.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { db, newId } from '../../db/db'
import { todayISO } from '../../lib/dates'
import { LEVEL_ICON, checkAnswer, nextCard, type Question } from '../../lib/academy'
import { useAcademyData, useBank } from '../../lib/useAcademy'
import { CODE_TASKS } from '../../data/academy/codeTasks'
import { QUIZ_TOPICS } from '../../data/academy/topics'
import { buildTour, finishTour, getTour, remainingMs, scoreTour, setTour, tourHistory, type TourResult, type TourState } from '../../lib/tour'
import Md, { Code } from '../../components/Md'
import { markActivity } from '../../db/actions'
import { saveFile } from '../../lib/native'
import Neiry from '../../components/Neiry'

const back = 'text-sm text-blue-700 underline dark:text-blue-400'
const card = 'rounded-2xl bg-white p-3.5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800'

export function useTour() {
  const [t, setT] = useState<TourState | null>(getTour)
  useEffect(() => {
    const f = () => setT(getTour())
    window.addEventListener('tour-change', f)
    window.addEventListener('storage', f)
    return () => { window.removeEventListener('tour-change', f); window.removeEventListener('storage', f) }
  }, [])
  return t
}

export function useClock(on: boolean) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!on) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [on])
  return now
}

export const fmtLeft = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60
  return `${h ? h + ':' : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(x).padStart(2, '0')}`
}

/** плашка с таймером на экране задачи, если она из идущего тура */
export function TourBanner({ id }: { id: string }) {
  const t = useTour()
  const now = useClock(!!t && !t.finishedAt)
  if (!t || t.finishedAt || !t.codeIds.includes(id)) return null
  const left = remainingMs(t, now)
  if (left <= 0) return <Link to="/academy/tour" className="mb-3 block rounded-xl bg-red-600 p-3 text-center font-bold text-white">⏰ Время тура вышло — к итогам</Link>
  return <Link to="/academy/tour" className="mb-3 flex justify-between rounded-xl bg-indigo-700 p-3 font-semibold text-white"><span>🏁 Пробный тур · разбор решения скрыт</span><span className="tabular-nums">{fmtLeft(left)}</span></Link>
}

export default function TourScreen() {
  const t = useTour()
  const bank = useBank()
  const data = useAcademyData()
  if (!bank || !data) return <p className="py-10 text-center text-slate-500">Загружаю…</p>
  if (!t) return <Setup bank={bank} solved={new Set(data.codes.filter((c) => c.solved).map((c) => c.id))} />
  if (t.finishedAt) return <Results t={t} bank={bank} />
  return <Running t={t} bank={bank} />
}

function Setup({ bank, solved }: { bank: Question[]; solved: Set<string> }) {
  const [min, setMin] = useState(120)
  const hist = tourHistory()
  return (
    <>
      <Link to="/academy" className={back}>← Академия</Link>
      <h1 className="mb-1 mt-1 text-[1.45rem]">🏁 Пробный тур</h1>
      <p className="mb-4 text-slate-600 dark:text-slate-400">Репетиция этапа: 12 вопросов уровня «Средний» и «Профи» и 3 задачи с кодом. Таймер идёт, даже если закрыть приложение. Разборов и подсказок нет до конца. Каждая часть стоит 100 баллов, максимум 400.</p>
      <section className={card}>
        <p className="mb-2 font-bold">Длительность</p>
        <div className="grid grid-cols-4 gap-2">
          {[45, 90, 120, 180].map((m) => (
            <button key={m} type="button" onClick={() => setMin(m)} className={`rounded-xl py-3 font-semibold ring-1 ${min === m ? 'bg-blue-700 text-white ring-blue-700' : 'ring-slate-300 dark:ring-slate-700'}`}>{m >= 60 ? `${m / 60} ч` : `${m} мин`}</button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">На районном этапе СПб тур длится несколько часов, поэтому раз в пару дней полезно сидеть все 2–3 часа без перерыва.</p>
        <button type="button" onClick={() => setTour(buildTour(bank, CODE_TASKS, solved, min))}
          className="mt-4 w-full rounded-2xl bg-blue-700 py-3 font-bold text-white">▶ Начать тур</button>
      </section>
      {hist.length > 0 && (
        <section className="mt-4">
          <h2 className="mb-2 text-lg font-bold">Прошлые туры</h2>
          <ul className="space-y-2">
            {hist.map((h, i) => (
              <li key={i} className={`${card} flex items-center justify-between`}>
                <span><b>{h.score}</b> / {h.max}<span className="block text-xs text-slate-500">{h.date.split('-').reverse().join('.')} · {h.usedMin} из {h.minutes} мин · вопросы {h.quiz[0]}/{h.quiz[1]} · код {h.code.map((c) => `${c.passed}/${c.total}`).join(', ')}</span></span>
                <span className="text-2xl">{h.score >= h.max * 0.75 ? '🥇' : h.score >= h.max * 0.5 ? '🥈' : '📚'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

function Running({ t, bank }: { t: TourState; bank: Question[] }) {
  const now = useClock(true)
  const left = remainingMs(t, now)
  const byId = useMemo(() => new Map(bank.map((q) => [q.id, q])), [bank])
  const [open, setOpen] = useState<number | null>(null)
  const [confirm, setConfirm] = useState(false)
  const done = Object.keys(t.answers).length
  const finishing = useRef(false)
  const finish = async () => {
    if (finishing.current) return
    finishing.current = true
    const r = finishTour(bank)
    if (!r) return
    // ответы тура идут в рейтинг тем и в повторение ошибок
    const today = todayISO()
    for (const id of t.qids) {
      const q = byId.get(id)
      const a = t.answers[id]
      if (!q || a === undefined) continue
      const ok = checkAnswer(q, a)
      await db.quizAnswers.add({ id: newId(), qid: q.id, topic: q.topic, level: q.level, date: today, at: new Date().toISOString(), ok, mode: 'exam' })
      const c = await db.quizCards.get(q.id)
      const n = nextCard(c, q, ok, today)
      if (n) await db.quizCards.put(n)
      else if (c) await db.quizCards.delete(q.id)
    }
    await markActivity('practiced', db, today)
  }
  useEffect(() => { if (left <= 0) void finish() })
  return (
    <>
      <div className="sticky top-0 z-10 -mx-4 mb-3 flex items-center justify-between bg-indigo-700 px-4 py-3 text-white">
        <span className="font-semibold">🏁 Пробный тур</span>
        <span className={`text-2xl font-extrabold tabular-nums ${left < 10 * 60_000 ? 'text-amber-300' : ''}`}>{fmtLeft(left)}</span>
      </div>
      <h2 className="mb-2 text-lg font-bold">Часть 1 · вопросы ({done}/{t.qids.length})</h2>
      <div className="mb-2 grid grid-cols-6 gap-1.5">
        {t.qids.map((id, i) => (
          <button key={id} type="button" onClick={() => setOpen(open === i ? null : i)}
            className={`h-11 rounded-xl font-bold ${open === i ? 'ring-2 ring-blue-600' : ''} ${t.answers[id] !== undefined ? 'bg-blue-700 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{i + 1}</button>
        ))}
      </div>
      {open !== null && byId.get(t.qids[open]) && (
        <TourQuestion key={t.qids[open]} q={byId.get(t.qids[open])!} given={t.answers[t.qids[open]]}
          onAnswer={(a) => { const cur = getTour(); if (cur) setTour({ ...cur, answers: { ...cur.answers, [t.qids[open]]: a } }); setOpen(open + 1 < t.qids.length ? open + 1 : null) }} />
      )}
      <h2 className="mb-2 mt-5 text-lg font-bold">Часть 2 · задачи с кодом</h2>
      <ul className="space-y-2">
        {t.codeIds.map((id, i) => {
          const task = CODE_TASKS.find((x) => x.id === id)!
          const r = t.code[id]
          return (
            <li key={id}>
              <Link to={`/academy/code/${id}`} className={`${card} flex items-center justify-between`}>
                <span><b>{i + 1}. {task.title}</b><span className="block text-xs text-slate-500">{LEVEL_ICON[task.level]} · тестов {task.tests.length} · 100 баллов</span></span>
                <span className={`rounded-lg px-2 py-1 text-sm font-bold ${r && r.passed === r.total ? 'bg-green-600 text-white' : r ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 dark:bg-slate-800'}`}>{r ? `${r.passed}/${r.total}` : '—'}</span>
              </Link>
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-xs text-slate-500">Баллы за задачу — доля пройденных тестов, засчитывается лучшая попытка. Решение не показывается до конца тура.</p>
      {confirm
        ? <div className="mt-5 grid grid-cols-2 gap-2"><button type="button" onClick={() => void finish()} className="rounded-2xl bg-red-600 py-4 font-bold text-white">Да, сдать</button><button type="button" onClick={() => setConfirm(false)} className="rounded-2xl py-4 font-bold ring-1 ring-slate-300 dark:ring-slate-700">Продолжить</button></div>
        : <button type="button" onClick={() => setConfirm(true)} className="mt-5 w-full rounded-2xl py-4 font-bold ring-1 ring-slate-300 dark:ring-slate-700">Завершить тур досрочно</button>}
    </>
  )
}

function TourQuestion({ q, given, onAnswer }: { q: Question; given?: number | string; onAnswer: (a: number | string) => void }) {
  const [text, setText] = useState(typeof given === 'string' ? given : '')
  const order = useMemo(() => {
    const o = q.opts ? q.opts.map((_, i) => i) : []
    if (!q.fixed) for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] }
    return o
  }, [q])
  return (
    <div className={`${card} mb-2`}>
      <Md text={q.q} className="text-[16px] font-medium" />
      {q.code && <Code code={q.code} />}
      {q.opts ? (
        <div className="mt-3 grid gap-2">
          {order.map((k) => (
            <button key={k} type="button" onClick={() => onAnswer(k)}
              className={`min-h-11 rounded-xl px-3 py-2 text-left ring-1 ${given === k ? 'bg-blue-50 ring-2 ring-blue-600 dark:bg-blue-950' : 'ring-slate-200 dark:ring-slate-700'}`}>
              {q.opts![k].includes('\n') ? <pre className="whitespace-pre-wrap font-mono text-sm">{q.opts![k]}</pre> : <Md text={q.opts![k]} />}
            </button>
          ))}
        </div>
      ) : (
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) onAnswer(text.trim()) }}>
          <input aria-label="Ответ" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" placeholder="Ответ"
            className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-lg dark:border-slate-700 dark:bg-slate-800" />
          <button type="submit" disabled={!text.trim()} className="rounded-xl bg-blue-700 px-4 font-semibold text-white disabled:opacity-40">OK</button>
        </form>
      )}
    </div>
  )
}

export function tourReport(r: TourResult, t: TourState, bank: Question[]): string {
  const byId = new Map(bank.map((q) => [q.id, q]))
  const lines = [`Пробный тур ${r.date}: ${r.score}/${r.max}, ${r.usedMin} из ${r.minutes} мин`, `Вопросы: ${r.quiz[0]}/${r.quiz[1]}`]
  t.qids.forEach((id, i) => {
    const q = byId.get(id)
    if (!q) return
    const a = t.answers[id]
    const topic = QUIZ_TOPICS.find((x) => x.id === q.topic)?.title ?? q.topic
    lines.push(`  ${i + 1}. [${topic}, ур. ${q.level}] ${a === undefined ? 'без ответа' : checkAnswer(q, a) ? 'верно' : 'неверно'} (${id})`)
  })
  lines.push('Код:')
  for (const c of r.code) lines.push(`  ${CODE_TASKS.find((x) => x.id === c.id)?.title ?? c.id}: ${c.passed}/${c.total} тестов`)
  return lines.join('\n')
}

function Results({ t, bank }: { t: TourState; bank: Question[] }) {
  const r = scoreTour(t, bank)
  const byId = new Map(bank.map((q) => [q.id, q]))
  const [msg, setMsg] = useState('')
  const share = async () => {
    const text = tourReport(r, t, bank)
    try { await navigator.clipboard.writeText(text); setMsg('Отчёт скопирован — пришли его мне в чат, разберём слабые места.') } catch { /* нет буфера */ }
    await saveFile(`tour-${r.date}.txt`, text, 'text/plain')
  }
  return (
    <>
      <div className="py-4 text-center">
        <Neiry mood={r.score >= r.max * 0.75 ? 'fire' : r.score >= r.max * 0.5 ? 'happy' : 'think'} size={88} className="mx-auto" />
        <h1 className="mt-2 text-3xl font-extrabold">{r.score} / {r.max}</h1>
        <p className="text-slate-600 dark:text-slate-400">Вопросы {r.quiz[0]}/{r.quiz[1]} · {r.usedMin} из {r.minutes} мин</p>
      </div>
      <section className="mb-4 space-y-2">
        {r.code.map((c) => {
          const task = CODE_TASKS.find((x) => x.id === c.id)!
          return <Link key={c.id} to={`/academy/code/${c.id}`} className={`${card} flex justify-between`}><span>💻 {task.title}</span><b>{Math.round((100 * c.passed) / c.total)} / 100</b></Link>
        })}
      </section>
      <h2 className="mb-2 text-lg font-bold">Разбор вопросов</h2>
      <div className="space-y-2">
        {t.qids.map((id, i) => {
          const q = byId.get(id)
          if (!q) return null
          const a = t.answers[id]
          const ok = a !== undefined && checkAnswer(q, a)
          const right = typeof q.ans === 'number' ? q.opts![q.ans] : q.ans[0]
          return (
            <details key={id} className={`${card} ${ok ? '' : 'ring-red-300 dark:ring-red-900'}`}>
              <summary className="cursor-pointer font-semibold">{ok ? '✅' : a === undefined ? '⬜' : '❌'} Вопрос {i + 1}</summary>
              <Md text={q.q} className="mt-2" />
              {q.code && <Code code={q.code} />}
              {!ok && <p className="mt-2 text-sm">Твой ответ: <b>{a === undefined ? '—' : typeof a === 'number' ? q.opts![a] : a}</b></p>}
              <div className="mt-1 text-sm">Правильно: <Md text={right} className="inline font-bold [&>p]:inline" /></div>
              <div className="mt-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><Md text={q.why} /></div>
            </details>
          )
        })}
      </div>
      <div className="mt-5 flex flex-col gap-2">
        <button type="button" onClick={share} className="rounded-2xl py-3 font-semibold ring-1 ring-slate-300 dark:ring-slate-700">📤 Отчёт для разбора с Claude</button>
        {msg && <p className="text-sm text-green-700 dark:text-green-400">{msg}</p>}
        <button type="button" onClick={() => setTour(null)} className="rounded-2xl bg-blue-700 py-3 font-bold text-white">Новый тур</button>
        <Link to="/academy" className="rounded-2xl py-3 text-center font-semibold ring-1 ring-slate-300 dark:ring-slate-700">В Академию</Link>
      </div>
    </>
  )
}
