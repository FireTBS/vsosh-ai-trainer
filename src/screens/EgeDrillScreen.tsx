// «Решать задания»: банк заданий ЕГЭ по номерам, проверка ответа, решение, учёт в отработке и в таймере.
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { db, newId } from '../db/db'
import { EGE, type EgeSubjectId } from '../data/ege'
import { taskStats, weakTasks } from '../lib/ege'
import { todayISO } from '../lib/dates'
import { markActivity } from '../db/actions'
import { startTimer } from '../components/TimeCard'
import {
  type BankTask, countByNumber, fixPath, fixPaths, isPart2, loadSolution, loadTasks, loadTexts, markSeen, pickNext, pointsFor, showAns,
} from '../lib/egeBank'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
function tex(src: string, display: boolean) {
  try { return katex.renderToString(src, { displayMode: display, throwOnError: false }) } catch { return esc(src) }
}
/** Текст с $формулами$ и **жирным** → html. */
export function renderRich(text: string): string {
  return text.split(/\n{2,}/).map((par) => {
    const marked = par.replace(/\*\*(.+?)\*\*/g, '\u0001$1\u0002')
    const html = marked.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g).map((p) => {
      if (p.startsWith('$$')) return tex(p.slice(2, -2), true)
      if (p.startsWith('$') && p.length > 1) return tex(p.slice(1, -1), false)
      return esc(p).replace(/\u0001/g, '<b>').replace(/\u0002/g, '</b>').replace(/\n/g, '<br>')
    }).join('')
    return `<p>${html}</p>`
  }).join('')
}

/** Длинная формула в банке лежит в нескольких вариантах переноса: показываем самый широкий, который влезает. */
function fitFormulas(root: HTMLElement) {
  const room = root.clientWidth - 8
  for (const box of root.querySelectorAll<HTMLElement>('.tvs')) {
    const vs = [...box.children] as HTMLElement[]
    vs.forEach((v) => v.classList.remove('on'))
    let pick = vs[vs.length - 1]
    for (const v of vs) {
      v.classList.add('on')
      const w = v.getBoundingClientRect().width
      v.classList.remove('on')
      if (w <= room) { pick = v; break }
    }
    pick?.classList.add('on')
  }
}

function Html({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = ref.current
    if (!root || !root.querySelector('.tvs')) return
    const fit = () => fitFormulas(root)
    fit()
    root.addEventListener('load', fit, true)
    window.addEventListener('resize', fit)
    return () => { root.removeEventListener('load', fit, true); window.removeEventListener('resize', fit) }
  }, [html])
  return <div ref={ref} className="bank-html" dangerouslySetInnerHTML={{ __html: fixPaths(html) }} />
}

function TaskBody({ t }: { t: BankTask }) {
  return (
    <>
      {t.html ? <Html html={t.html} /> : <div className="bank-html" dangerouslySetInnerHTML={{ __html: renderRich(t.text ?? '') }} />}
      {t.img?.map((src) => <img key={src} className="mx-auto my-2 max-w-full rounded-lg bg-white" src={fixPath(src)} alt="" />)}
      {t.code && <pre className="my-2 overflow-x-auto rounded-lg bg-slate-900 p-3 text-sm text-slate-100">{t.code}</pre>}
      {t.files?.length ? (
        <div className="my-2 flex flex-wrap gap-2">
          {t.files.map((f) => <a key={f.path} href={fixPath(f.path)} download={f.name} className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-blue-700 dark:bg-slate-800 dark:text-blue-400">📎 {f.name}</a>)}
        </div>
      ) : null}
    </>
  )
}

const btn = 'rounded-xl bg-blue-700 px-4 py-3 font-semibold text-white disabled:opacity-40'
const btn2 = 'rounded-xl px-4 py-3 font-semibold ring-1 ring-slate-300 dark:ring-slate-700'

export default function EgeDrillScreen() {
  const id = useParams().id as EgeSubjectId
  const s = EGE[id]
  const [params, setParams] = useSearchParams()
  const [tasks, setTasks] = useState<BankTask[] | null>(null)
  const mocks = useLiveQuery(() => db.egeMocks.where('subject').equals(id).toArray(), [id])
  const practice = useLiveQuery(() => db.egePractice.where('subject').equals(id).toArray(), [id])

  useEffect(() => { loadTasks(id).then(setTasks) }, [id])

  const weak = useMemo(() => (mocks && practice ? weakTasks(id, taskStats(id, mocks, practice, todayISO()), 5).map((w) => w.n) : []), [id, mocks, practice])
  const n = Number(params.get('n')) || weak[0] || 1
  const setN = (k: number) => setParams({ n: String(k) }, { replace: true })

  if (!s) return <p>Нет такого предмета.</p>
  if (!tasks) return <p>Загружаю банк…</p>
  if (!tasks.length) {
    return (
      <>
        <Link to={`/ege/${id}`} className="text-sm text-blue-700 underline dark:text-blue-400">← {s.name}</Link>
        <h1 className="mb-3 text-2xl font-bold">Задания: {s.short}</h1>
        <p className="rounded-2xl bg-amber-50 p-4 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          Банк заданий есть только в приложении для телефона (APK). Здесь можно вносить отработку вручную на экране предмета.
        </p>
      </>
    )
  }

  const counts = countByNumber(tasks)
  return (
    <>
      <Link to={`/ege/${id}`} className="text-sm text-blue-700 underline dark:text-blue-400">← {s.name}</Link>
      <h1 className="mb-1 text-2xl font-bold">Задания: {s.short}</h1>
      <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">Выбери номер. Красная точка — слабый номер по пробникам и отработке. Каждый ответ идёт в статистику, таймер ЕГЭ включается сам.</p>
      <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Номер задания">
        {s.tasks.map((t) => {
          const c = counts.get(t.n)
          const on = t.n === n
          return (
            <button key={t.n} type="button" role="tab" aria-selected={on} disabled={!c} onClick={() => setN(t.n)} title={t.title}
              className={`relative h-10 w-10 rounded-lg text-sm font-bold disabled:opacity-30 ${on ? 'bg-blue-700 text-white' : 'bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800'}`}>
              {t.n}
              {weak.includes(t.n) && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-red-600" />}
            </button>
          )
        })}
      </div>
      <Drill key={`${id}-${n}`} subject={id} n={n} tasks={tasks} count={counts.get(n)} />
    </>
  )
}

function Drill({ subject, n, tasks, count }: { subject: EgeSubjectId; n: number; tasks: BankTask[]; count?: { total: number; done: number } }) {
  const info = EGE[subject].tasks.find((t) => t.n === n)
  const max = info?.max ?? 1
  const [task, setTask] = useState<BankTask | null>(() => pickNext(tasks, n, null))
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState<{ pts: number } | null>(null)
  const [sol, setSol] = useState<string | null | undefined>(null)
  const [passage, setPassage] = useState<string | null>(null)
  const [solved, setSolved] = useState({ ok: 0, all: 0 })

  useEffect(() => {
    setPassage(null)
    if (task?.passage) loadTexts().then((m) => setPassage(m[task.passage!] ?? null))
  }, [task])

  if (!task) return <p>По этому номеру в банке пока нет заданий.</p>

  const record = async (pts: number) => {
    const ok = pts === max
    markSeen(task.id, ok)
    setSolved((v) => ({ ok: v.ok + (ok ? 1 : 0), all: v.all + 1 }))
    const running = await db.timeLog.filter((e) => e.endedAt === null).first()
    if (!running) await startTimer('ege')
    await db.egePractice.add({ id: newId(), subject, task: n, date: todayISO(), total: 1, correct: ok ? 1 : 0 })
    await markActivity('practiced', db, todayISO())
  }
  const check = async () => {
    const pts = pointsFor(subject, task, answer, max)
    setResult({ pts })
    await record(pts)
  }
  const showSol = async () => setSol((await loadSolution(subject, task)) ?? undefined)
  const next = () => {
    setTask(pickNext(tasks, n, task.id))
    setAnswer('')
    setResult(null)
    setSol(null)
    window.scrollTo({ top: 0 })
  }

  const part2 = isPart2(task)
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <p className="mb-2 text-sm text-slate-500">
        №{n}{info ? ` · ${info.title}` : ''}{max > 1 ? ` · ${max} балла` : ''}
        {count ? ` · решено ${count.done} из ${count.total}` : ''}
        {solved.all ? ` · сейчас ${solved.ok}/${solved.all}` : ''}
      </p>
      {passage && (
        <details className="mb-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
          <summary className="cursor-pointer font-semibold">Текст к заданию</summary>
          <div className="mt-2 max-h-[45vh] overflow-y-auto"><Html html={passage} /></div>
        </details>
      )}
      <TaskBody t={task} />

      {!part2 && !result && (
        task.opts ? (
          <div className="mt-3 grid gap-2">
            {task.opts.map((o) => (
              <button key={o} type="button" className={btn2} onClick={() => { setAnswer(o); const pts = pointsFor(subject, task, o, max); setResult({ pts }); record(pts) }}>{o}</button>
            ))}
          </div>
        ) : (
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (answer.trim()) check() }}>
            <input aria-label="Ответ" value={answer} onChange={(e) => setAnswer(e.target.value)} autoComplete="off" inputMode={subject === 'rus' ? 'text' : 'decimal'}
              placeholder="Ответ" className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-3 text-lg dark:border-slate-700 dark:bg-slate-800" />
            <button type="submit" className={btn} disabled={!answer.trim()}>Проверить</button>
          </form>
        )
      )}

      {result && (
        <div className={`mt-3 rounded-xl p-3 font-semibold ${result.pts === max ? 'bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-300' : result.pts > 0 ? 'bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200' : 'bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-300'}`}>
          {result.pts === max ? '✓ Верно' : result.pts > 0 ? `Почти: ${result.pts} из ${max}` : '✗ Неверно'}
          {result.pts !== max && <span className="block font-normal">Правильный ответ: <b>{task.ans.map(showAns).join(' или ')}</b></span>}
        </div>
      )}

      {part2 && (
        <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">
          Задание второй части: реши на бумаге, открой решение и честно отметь результат.
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {(task.sol || task.hasSol) && sol === null && <button type="button" className={btn2} onClick={showSol}>Решение</button>}
        {part2 && !result && (
          <>
            <button type="button" className={btn} onClick={() => { setResult({ pts: max }); record(max) }}>Решил</button>
            <button type="button" className={btn2} onClick={() => { setResult({ pts: 0 }); record(0) }}>Не решил</button>
          </>
        )}
        {(result || part2) && <button type="button" className={btn} onClick={next}>Дальше →</button>}
        {!result && !part2 && <button type="button" className={btn2} onClick={next}>Другое задание</button>}
      </div>

      {sol !== null && (
        <div className="mt-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
          <p className="mb-1 font-semibold">Решение</p>
          {sol ? (task.html ? <Html html={sol} /> : <div className="bank-html" dangerouslySetInnerHTML={{ __html: renderRich(sol) }} />) : <p className="text-sm">Решения в банке нет.</p>}
        </div>
      )}
      {task.src?.name && (
        <p className="mt-3 text-xs text-slate-500">
          Источник: {task.src.url ? <a href={task.src.url} className="underline">{task.src.name}</a> : task.src.name}
        </p>
      )}
    </div>
  )
}
