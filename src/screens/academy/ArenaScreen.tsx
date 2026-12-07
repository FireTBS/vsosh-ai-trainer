// Арена: мини-Kaggle в телефоне. Пишешь решение на pandas + sklearn, сдаёшь submission.csv, получаешь метрику и медаль.
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { EditorView, basicSetup } from 'codemirror'
import { EditorState } from '@codemirror/state'
import { python } from '@codemirror/lang-python'
import { oneDark } from '@codemirror/theme-one-dark'
import { COMPS, METRIC_NAME, RESULT_MARK, arenaHarness, lowerBetter, medalOf, type Comp } from '../../data/academy/arena'
import { PythonRunner, type RunnerState } from '../../lib/python'
import Md from '../../components/Md'
import AiHelp from '../../components/AiHelp'
import { markActivity } from '../../db/actions'

const back = 'text-sm text-blue-700 underline dark:text-blue-400'
const MEDAL = ['', '🥉', '🥈', '🥇']
interface Attempt { at: string; score: number }

function attempts(id: string): Attempt[] {
  try { return JSON.parse(localStorage.getItem(`arena-${id}`) ?? '[]') } catch { return [] }
}
function best(c: Comp): number | null {
  const a = attempts(c.id)
  if (!a.length) return null
  return a.reduce((b, x) => (lowerBetter(c.metric) ? Math.min(b, x.score) : Math.max(b, x.score)), a[0].score)
}

export default function ArenaScreen() {
  const id = useParams().id
  return id ? <CompScreen key={id} id={id} /> : <ArenaList />
}

function ArenaList() {
  return (
    <>
      <Link to="/academy" className={back}>← Академия</Link>
      <h1 className="mb-1 mt-1 text-2xl font-bold">🏟️ Арена</h1>
      <p className="mb-4 text-slate-600 dark:text-slate-400">Мини-Kaggle прямо в телефоне: данные, pandas и scikit-learn, свой лидерборд попыток и медали. Тренировка ML-тура регионального и заключительного этапов. При первом запуске скачается scikit-learn (около 30 МБ), дальше работает без интернета.</p>
      <ul className="space-y-2">
        {COMPS.map((c) => {
          const b = best(c)
          return (
            <li key={c.id}>
              <Link to={`/academy/arena/${c.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                <span className="text-3xl">{c.icon}</span>
                <span className="min-w-0 flex-1"><b className="block">{c.title}</b><span className="text-xs text-slate-500">{METRIC_NAME[c.metric]} · медали {c.medals.join(' / ')}{lowerBetter(c.metric) ? ' (меньше — лучше)' : ''}</span></span>
                {b !== null && <span className="text-right text-sm font-bold">{MEDAL[medalOf(c, b)]} {b.toFixed(4)}</span>}
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function CompScreen({ id }: { id: string }) {
  const c = COMPS.find((x) => x.id === id)
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const runner = useRef<PythonRunner | null>(null)
  const result = useRef<{ score?: number; error?: string } | null>(null)
  const [state, setState] = useState<RunnerState>('loading')
  const [log, setLog] = useState('')
  const [res, setRes] = useState<{ score?: number; error?: string } | null>(null)
  const [hist, setHist] = useState<Attempt[]>(() => attempts(id))

  useEffect(() => {
    if (!c) return
    let saved = ''
    try { saved = localStorage.getItem(`arena-code-${c.id}`) ?? '' } catch { /* нет хранилища */ }
    const dark = document.documentElement.classList.contains('dark')
    view.current = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: saved || c.starter,
        extensions: [basicSetup, python(), EditorView.theme({ '&': { fontSize: '14px' }, '.cm-scroller': { minHeight: '260px', maxHeight: '60vh' } }), ...(dark ? [oneDark] : [])],
      }),
    })
    runner.current = new PythonRunner({
      onState: (s) => setState(s),
      onOutput: (text, kind) => {
        if (kind === 'info') { setLog((l) => (l + text).slice(-6000)); return }
        for (const line of text.split('\n')) {
          if (line.startsWith(RESULT_MARK)) { result.current = JSON.parse(line.slice(RESULT_MARK.length)); setRes(result.current) } else if (line) setLog((l) => (l + line + '\n').slice(-6000))
        }
      },
    })
    return () => { view.current?.destroy(); runner.current?.dispose() }
  }, [c])

  if (!c) return <p>Нет такого соревнования.</p>

  const submit = async () => {
    if (!runner.current || state !== 'ready') return
    const code = view.current?.state.doc.toString() ?? ''
    try { localStorage.setItem(`arena-code-${c.id}`, code) } catch { /* нет хранилища */ }
    result.current = null
    setRes(null)
    setLog('')
    await runner.current.run(arenaHarness(c, code))
    const r = result.current as { score?: number } | null
    if (r && typeof r.score === 'number') {
      const next = [{ at: new Date().toISOString(), score: r.score }, ...hist].slice(0, 100)
      setHist(next)
      try { localStorage.setItem(`arena-${c.id}`, JSON.stringify(next)) } catch { /* нет хранилища */ }
      await markActivity('practiced')
    } else if (!r) setRes({ error: 'Решение упало с ошибкой — смотри вывод ниже.' })
  }

  const b = best(c)
  return (
    <>
      <Link to="/academy/arena" className={back}>← Арена</Link>
      <h1 className="mt-1 text-xl font-bold">{c.icon} {c.title}</h1>
      <p className="mb-2 text-xs text-slate-500">{METRIC_NAME[c.metric]}{lowerBetter(c.metric) ? ' (меньше — лучше)' : ''} · 🥉 {c.medals[0]} · 🥈 {c.medals[1]} · 🥇 {c.medals[2]}{b !== null ? ` · твой лучший: ${b.toFixed(4)} ${MEDAL[medalOf(c, b)]}` : ''}</p>
      <Md text={c.about} className="md text-[15px]" />
      <div ref={host} className="mt-4 overflow-hidden rounded-xl ring-1 ring-slate-300 dark:ring-slate-700" />
      <div className="sticky bottom-20 mt-3 flex gap-2">
        <button type="button" onClick={submit} disabled={state !== 'ready'} className="flex-1 rounded-2xl bg-blue-700 py-4 text-lg font-bold text-white shadow-lg disabled:opacity-50">
          {state === 'loading' ? '⏳ Загружаю Python…' : state === 'running' ? '⏳ Обучаю и считаю…' : state === 'error' ? 'Python не загрузился' : '▶ Запустить и сдать'}
        </button>
        {state === 'running' && <button type="button" onClick={() => runner.current?.stop()} className="rounded-2xl px-4 font-semibold ring-1 ring-slate-300 dark:ring-slate-700">⛔</button>}
      </div>
      <button type="button" onClick={() => view.current?.dispatch({ changes: { from: 0, to: view.current.state.doc.length, insert: c.starter } })} className="mt-2 w-full py-2 text-sm text-slate-500 underline">Вернуть стартовый код</button>
      {res?.error && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950 dark:text-red-300">{res.error}</p>}
      {typeof res?.score === 'number' && (
        <p className="mt-3 rounded-xl bg-green-50 p-3 text-lg font-bold text-green-800 dark:bg-green-950 dark:text-green-300">
          {METRIC_NAME[c.metric]}: {res.score.toFixed(4)} {MEDAL[medalOf(c, res.score)] || '— пока без медали'}
        </p>
      )}
      {log && <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-900 p-3 font-mono text-xs text-slate-100">{log}</pre>}
      <AiHelp mode="hint" label="🤖 Как улучшить скор? (подсказка без готового кода)" build={() => `Соревнование «${c.title}». ${c.about}\n\nМой текущий код:\n\`\`\`python\n${view.current?.state.doc.toString() ?? ''}\n\`\`\`\nЛучший результат: ${b ?? 'ещё нет'} (${METRIC_NAME[c.metric]}). Медали: ${c.medals.join(' / ')}.`} />
      {hist.length > 0 && (
        <section className="mt-5">
          <h2 className="mb-2 font-bold">Мои попытки</h2>
          <ol className="space-y-1 text-sm">
            {hist.slice(0, 15).map((h, i) => (
              <li key={i} className="flex justify-between rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                <span>{new Date(h.at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                <b>{h.score.toFixed(4)} {MEDAL[medalOf(c, h.score)]}</b>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  )
}
