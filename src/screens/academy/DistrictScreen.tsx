// Пробный тур «как район СПб»: 9 задач A–I, код + ответы + CSV, таймер, разбор закрыт до сдачи.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { db, newId } from '../../db/db'
import { todayISO } from '../../lib/dates'
import { nextCard, checkAnswer, type Question } from '../../lib/academy'
import { useAcademyData, useBank } from '../../lib/useAcademy'
import { CODE_TASKS } from '../../data/academy/codeTasks'
import { buildDistrict, districtHistory, districtLeft, finishDistrict, getDistrict, itemPoints, setDistrict, type DistrictItem, type DistrictState } from '../../lib/district'
import { makeCsvTask } from '../../lib/csvTask'
import { fmtLeft, useClock } from './TourScreen'
import Md from '../../components/Md'
import Neiry from '../../components/Neiry'
import { markActivity } from '../../db/actions'
import { saveFile } from '../../lib/native'
import { startTimer } from '../../components/TimeCard'

const card = 'rounded-2xl bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800'
const input = 'w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base dark:border-slate-700 dark:bg-slate-800'
const KIND_ICON = { code: '💻', answer: '✍️', csv: '📊' } as const

export function useDistrict() {
  const [t, setT] = useState<DistrictState | null>(getDistrict)
  useEffect(() => {
    const f = () => setT(getDistrict())
    window.addEventListener('district-change', f)
    window.addEventListener('storage', f)
    return () => { window.removeEventListener('district-change', f); window.removeEventListener('storage', f) }
  }, [])
  return t
}

/** плашка с таймером на экране задачи с кодом, если она из идущего тура-района */
export function DistrictBanner({ id }: { id: string }) {
  const t = useDistrict()
  const now = useClock(!!t && !t.finishedAt)
  const it = t?.items.find((i) => i.kind === 'code' && i.ref === id)
  if (!t || t.finishedAt || !it) return null
  const left = districtLeft(t, now)
  if (left <= 0) return <Link to="/academy/district" className="mb-3 block rounded-xl bg-red-600 p-3 text-center font-bold text-white">⏰ Время тура вышло — к итогам</Link>
  return <Link to="/academy/district" className="mb-3 flex justify-between rounded-xl bg-slate-900 p-3 font-semibold text-white"><span>🏁 Задача {it.letter} · ← к туру</span><span className="tabular-nums text-neon">{fmtLeft(left)}</span></Link>
}

export default function DistrictScreen() {
  const t = useDistrict()
  const bank = useBank()
  const data = useAcademyData()
  if (!bank || !data) return <p className="py-10 text-center text-slate-500">Загружаю…</p>
  if (!t) return <Setup bank={bank} solved={new Set(data.codes.filter((c) => c.solved).map((c) => c.id))} />
  if (t.finishedAt) return <Results t={t} bank={bank} />
  return <Running t={t} bank={bank} />
}

function Setup({ bank, solved }: { bank: Question[]; solved: Set<string> }) {
  const [min, setMin] = useState(240)
  const hist = districtHistory()
  return (
    <>
      <Link to="/vsosh" className="text-sm text-blue-700 dark:text-blue-400">← ВсОШ</Link>
      <section className="mb-3 mt-1 flex items-center gap-3 rounded-2xl bg-slate-900 p-3.5 text-white dark:ring-1 dark:ring-slate-800">
        <Neiry mood="fire" size={52} />
        <div className="min-w-0 flex-1">
          <h1 className="text-[1.25rem] text-white">Тур как на районе</h1>
          <p className="text-[13px] text-slate-400">9 задач A–I по 100 баллов: код, ответы-числа и анализ CSV. Формат как у района СПб 2025.</p>
        </div>
      </section>
      <section className={`${card} mb-3 p-3.5`}>
        <ul className="mb-3 space-y-1 text-sm">
          <li>💻 <b>A, E, F, G, H</b> — программа, проверка на тестах, баллы за долю тестов</li>
          <li>✍️ <b>B, C, D</b> — только ответ-число, 100 или 0</li>
          <li>📊 <b>I</b> — два CSV-файла, ответ из двух чисел, по 50 баллов</li>
        </ul>
        <p className="mb-2 text-sm font-bold">Длительность</p>
        <div className="grid grid-cols-4 gap-2">
          {[90, 150, 180, 240].map((m) => (
            <button key={m} type="button" onClick={() => setMin(m)} className={`rounded-xl py-2.5 text-sm font-semibold ring-1 ${min === m ? 'bg-blue-700 text-white ring-blue-700' : 'ring-slate-300 dark:ring-slate-700'}`}>{m % 60 ? `${(m / 60).toFixed(1).replace('.', ',')} ч` : `${m / 60} ч`}</button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">Точная длительность района-2026 не объявлена; на туре 2025 было несколько часов. Разборы откроются только после сдачи.</p>
        <button type="button" onClick={() => { setDistrict(buildDistrict(bank, CODE_TASKS, solved, min)); void startTimer('olymp') }}
          className="mt-3 w-full rounded-2xl bg-blue-700 py-3 font-bold text-white">▶ Начать тур</button>
      </section>
      {hist.length > 0 && (
        <section className={`${card} divide-y divide-slate-100 dark:divide-slate-800`}>
          <h2 className="p-3.5 pb-2 text-[1rem] font-bold">Прошлые попытки</h2>
          {hist.map((h, i) => (
            <div key={i} className="flex items-center gap-3 px-3.5 py-2.5">
              <span className="min-w-0 flex-1">
                <b>{h.score}</b> <span className="text-sm text-slate-500">/ {h.max}</span>
                <span className="block truncate text-xs text-slate-500">{h.date.split('-').reverse().join('.')} · {h.usedMin} мин · {h.per.map((p) => `${p.letter}${p.points}`).join(' ')}</span>
              </span>
              <span className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><span className="block h-full rounded-full bg-blue-600" style={{ width: `${(100 * h.score) / h.max}%` }} /></span>
            </div>
          ))}
        </section>
      )}
    </>
  )
}

function setAnswer(letter: string, v: string) {
  const cur = getDistrict()
  if (cur && !cur.finishedAt) setDistrict({ ...cur, answers: { ...cur.answers, [letter]: v } })
}

function Running({ t, bank }: { t: DistrictState; bank: Question[] }) {
  const now = useClock(true)
  const left = districtLeft(t, now)
  const byId = useMemo(() => new Map(bank.map((q) => [q.id, q])), [bank])
  const [open, setOpen] = useState<string | null>(null)
  const [confirm, setConfirm] = useState(false)
  const finishing = useRef(false)
  const finish = async () => {
    if (finishing.current) return
    finishing.current = true
    const r = finishDistrict(bank)
    if (!r) return
    // ответы B–D идут в рейтинг тем и в повторение ошибок с интервалами
    const today = todayISO()
    for (const it of t.items) {
      if (it.kind !== 'answer') continue
      const q = byId.get(it.ref)
      const a = (t.answers[it.letter] ?? '').trim()
      if (!q || !a) continue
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
  const status = (it: DistrictItem) => {
    if (it.kind === 'code') { const c = t.code[it.ref]; return c ? `${c.passed}/${c.total}` : '—' }
    return (t.answers[it.letter] ?? '').trim() ? 'сдано' : '—'
  }
  return (
    <>
      <div className="sticky top-0 z-10 -mx-4 mb-3 flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
        <span className="font-semibold">🏁 Тур как на районе</span>
        <span className={`font-display text-2xl font-semibold tabular-nums ${left < 10 * 60_000 ? 'text-amber-300' : 'text-neon'}`}>{fmtLeft(left)}</span>
      </div>
      <ul className={`${card} divide-y divide-slate-100 dark:divide-slate-800`}>
        {t.items.map((it) => {
          const st = status(it)
          const title = it.kind === 'code' ? CODE_TASKS.find((c) => c.id === it.ref)?.title : it.kind === 'csv' ? makeCsvTask(Number(it.ref)).title : 'Задача с ответом'
          return (
            <li key={it.letter}>
              {it.kind === 'code'
                ? <Link to={`/academy/code/${it.ref}`} className="flex items-center gap-3 px-3.5 py-2.5"><Row it={it} title={title} st={st} /></Link>
                : <button type="button" onClick={() => setOpen(open === it.letter ? null : it.letter)} className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left"><Row it={it} title={title} st={st} /></button>}
              {open === it.letter && it.kind === 'answer' && byId.get(it.ref) && (
                <div className="px-3.5 pb-3.5">
                  <Md text={byId.get(it.ref)!.q} className="text-[15px]" />
                  <input aria-label={`Ответ ${it.letter}`} defaultValue={t.answers[it.letter] ?? ''} autoComplete="off" inputMode="decimal" placeholder="Ответ" onChange={(e) => setAnswer(it.letter, e.target.value)} className={`${input} mt-2`} />
                  <p className="mt-1 text-xs text-slate-500">Ответ сохраняется сам, менять можно до конца тура. Дробь — через точку или запятую.</p>
                </div>
              )}
              {open === it.letter && it.kind === 'csv' && <CsvPanel it={it} t={t} />}
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-xs text-slate-500">Задачи с кодом открываются отдельно: проверка на тестах как в pcms, засчитывается лучшая попытка, решение и подсказки скрыты до конца тура.</p>
      {confirm
        ? <div className="mt-4 grid grid-cols-2 gap-2"><button type="button" onClick={() => void finish()} className="rounded-2xl bg-red-600 py-3 font-bold text-white">Да, сдать</button><button type="button" onClick={() => setConfirm(false)} className="rounded-2xl py-3 font-bold ring-1 ring-slate-300 dark:ring-slate-700">Продолжить</button></div>
        : <button type="button" onClick={() => setConfirm(true)} className="mt-4 w-full rounded-2xl py-3 font-bold ring-1 ring-slate-300 dark:ring-slate-700">Завершить тур досрочно</button>}
    </>
  )
}

function Row({ it, title, st }: { it: DistrictItem; title?: string; st: string }) {
  return (
    <>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 font-display text-base font-semibold dark:bg-slate-800">{it.letter}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{title}</span>
        <span className="block text-xs text-slate-500">{KIND_ICON[it.kind]} {it.label}</span>
      </span>
      <span className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-bold ${st === '—' ? 'bg-slate-100 text-slate-500 dark:bg-slate-800' : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'}`}>{st}</span>
    </>
  )
}

function CsvPanel({ it, t }: { it: DistrictItem; t: DistrictState }) {
  const task = useMemo(() => makeCsvTask(Number(it.ref)), [it.ref])
  const navigate = useNavigate()
  const [msg, setMsg] = useState('')
  return (
    <div className="px-3.5 pb-3.5">
      <Md text={task.statement} className="text-[15px]" />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => { localStorage.setItem('notebook-preload', JSON.stringify(task.files)); navigate('/academy/notebook') }}
          className="rounded-xl bg-blue-700 py-2.5 text-sm font-bold text-white">📓 Открыть в ноутбуке</button>
        <button type="button" onClick={async () => { for (const f of task.files) await saveFile(f.name, f.text, 'text/csv'); setMsg('Файлы сохранены') }}
          className="rounded-xl py-2.5 text-sm font-bold ring-1 ring-slate-300 dark:ring-slate-700">⬇️ Скачать CSV</button>
      </div>
      {msg && <p className="mt-1 text-xs text-lime-700 dark:text-neon">{msg}</p>}
      <p className="mt-2 text-xs text-slate-500">В ноутбуке файлы уже лежат рядом: <code>pd.read_csv('{task.files[0].name}', sep=';')</code>. Таймер тура идёт.</p>
      <input aria-label={`Ответ ${it.letter}`} defaultValue={t.answers[it.letter] ?? ''} autoComplete="off" placeholder="Два числа через пробел" onChange={(e) => setAnswer(it.letter, e.target.value)} className={`${input} mt-2`} />
    </div>
  )
}

function Results({ t, bank }: { t: DistrictState; bank: Question[] }) {
  const byId = useMemo(() => new Map(bank.map((q) => [q.id, q])), [bank])
  const r = useMemo(() => {
    const per = t.items.map((it) => itemPoints(it, t, byId))
    return { per, score: per.reduce((a, b) => a + b, 0), max: 100 * t.items.length }
  }, [t, byId])
  const used = Math.round(((t.finishedAt ? Date.parse(t.finishedAt) : Date.now()) - Date.parse(t.startedAt)) / 60_000)
  return (
    <>
      <div className="py-3 text-center">
        <Neiry mood={r.score >= r.max * 0.7 ? 'fire' : r.score >= r.max * 0.4 ? 'happy' : 'think'} size={80} className="mx-auto" />
        <h1 className="mt-2 text-3xl">{r.score} <span className="text-lg text-slate-500">/ {r.max}</span></h1>
        <p className="text-sm text-slate-500">{Math.min(used, t.minutes)} из {t.minutes} мин · порог прохода на регион заранее не известен, считай свою динамику</p>
      </div>
      <div className="space-y-2">
        {t.items.map((it, i) => <ResultItem key={it.letter} it={it} t={t} q={byId.get(it.ref)} points={r.per[i]} />)}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setDistrict(null)} className="rounded-2xl bg-blue-700 py-3 font-bold text-white">Новый тур</button>
        <Link to="/academy/quiz?mode=review" className="rounded-2xl py-3 text-center font-semibold ring-1 ring-slate-300 dark:ring-slate-700">🔁 Мои ошибки</Link>
      </div>
    </>
  )
}

function ResultItem({ it, t, q, points }: { it: DistrictItem; t: DistrictState; q?: Question; points: number }) {
  const mark = points === 100 ? '✅' : points > 0 ? '🟡' : '❌'
  const head = <summary className="flex cursor-pointer items-center gap-2 font-semibold"><span>{mark} {it.letter}</span><span className="min-w-0 flex-1 truncate text-sm font-normal text-slate-500">{KIND_ICON[it.kind]} {it.label}</span><b>{points}</b></summary>
  if (it.kind === 'code') {
    const task = CODE_TASKS.find((c) => c.id === it.ref)
    const c = t.code[it.ref]
    return (
      <details className={`${card} p-3.5`}>
        {head}
        <p className="mt-2 text-sm">{task?.title}: тестов {c ? `${c.passed}/${c.total}` : 'не сдавал'}.</p>
        {task && <div className="mt-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><Md text={task.why} /></div>}
        <Link to={`/academy/code/${it.ref}`} className="mt-2 inline-block text-sm font-semibold text-blue-700 dark:text-blue-400">Открыть задачу и эталонное решение →</Link>
      </details>
    )
  }
  if (it.kind === 'csv') {
    const task = makeCsvTask(Number(it.ref))
    return (
      <details className={`${card} p-3.5`}>
        {head}
        <p className="mt-2 text-sm">Твой ответ: <b>{t.answers[it.letter] || '—'}</b> · правильно: <b>{task.answer.join(' ')}</b></p>
        <div className="mt-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><Md text={task.why} /></div>
      </details>
    )
  }
  return (
    <details className={`${card} p-3.5`}>
      {head}
      {q && <>
        <Md text={q.q} className="mt-2" />
        <p className="mt-2 text-sm">Твой ответ: <b>{t.answers[it.letter] || '—'}</b> · правильно: <b>{Array.isArray(q.ans) ? q.ans[0] : ''}</b></p>
        <div className="mt-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><Md text={q.why} /></div>
      </>}
    </details>
  )
}
