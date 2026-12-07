// Задачи с кодом: список и решение с проверкой на тестах прямо в телефоне (Pyodide).
import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { EditorView, basicSetup } from 'codemirror'
import { EditorState } from '@codemirror/state'
import { python } from '@codemirror/lang-python'
import { oneDark } from '@codemirror/theme-one-dark'
import { db } from '../../db/db'
import { todayISO } from '../../lib/dates'
import { LEVEL_ICON, LEVEL_NAME, XP } from '../../lib/academy'
import { useAcademyData } from '../../lib/useAcademy'
import { CODE_TASKS } from '../../data/academy/codeTasks'
import { QUIZ_TOPICS } from '../../data/academy/topics'
import { PythonRunner, type RunnerState } from '../../lib/python'
import { buildHarness, parseResult, type TestResult } from '../../lib/codeJudge'
import Md, { Code } from '../../components/Md'
import { markActivity } from '../../db/actions'
import { TourBanner } from './TourScreen'
import AiHelp from '../../components/AiHelp'
import { codeHints } from '../../lib/mistake'
import Terms from '../../components/Terms'
import { recordTourCode, tourHas } from '../../lib/tour'
import { districtHas, recordDistrictCode } from '../../lib/district'
import { DistrictBanner } from './DistrictScreen'

const back = 'text-sm text-blue-700 underline dark:text-blue-400'

const FILTERS = {
  all: { label: 'Все', test: () => true },
  past: { label: '🏆 Прошлые туры', test: (id: string) => /^(spb25|msk25)-/.test(id) },
  ml: { label: '🤖 ML и данные', test: (_id: string, topic: string) => ['ml', 'val', 'prep', 'lin', 'trees', 'unsup', 'dl', 'nlp', 'pd', 'np'].includes(topic) },
  algo: { label: '⚙️ Алгоритмы', test: (id: string, topic: string) => ['algo', 'math', 'py'].includes(topic) && !/^(spb25|msk25)-/.test(id) },
  kege: { label: '💾 КЕГЭ', test: (_id: string, topic: string) => topic === 'ege-inf' },
}

export default function CodeListScreen() {
  const data = useAcademyData()
  const sol = new Map(data?.codes.map((c) => [c.id, c]) ?? [])
  const solved = CODE_TASKS.filter((t) => sol.get(t.id)?.solved).length
  const [params] = useSearchParams()
  const init = params.get('f')
  const [f, setF] = useState<keyof typeof FILTERS>(init && init in FILTERS ? (init as keyof typeof FILTERS) : 'all')
  return (
    <>
      <Link to="/academy" className={back}>← Академия</Link>
      <h1 className="mb-1 mt-1 text-[1.45rem]">💻 Задачи с кодом</h1>
      <p className="mb-2 text-sm text-slate-600 dark:text-slate-400">Как на районе: читаешь ввод, печатаешь ответ, проверка на тестах. Python работает в телефоне. +{XP.code} опыта за задачу.</p>
      <div className="mb-3 flex items-center gap-2 text-xs text-slate-500">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><span className="block h-full rounded-full bg-blue-600" style={{ width: `${(solved / CODE_TASKS.length) * 100}%` }} /></span>
        <span className="font-semibold">{solved}/{CODE_TASKS.length}</span>
      </div>
      <div className="mb-2 flex gap-1.5 overflow-x-auto">
        {(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map((k) => (
          <button key={k} type="button" onClick={() => setF(k)}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${f === k ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{FILTERS[k].label}</button>
        ))}
      </div>
      <ul className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200 dark:divide-slate-800 dark:bg-slate-900 dark:ring-slate-800">
        {CODE_TASKS.map((t, i) => {
          if (!FILTERS[f].test(t.id, t.topic)) return null
          const s = sol.get(t.id)
          const topic = QUIZ_TOPICS.find((x) => x.id === t.topic)
          return (
            <li key={t.id}>
              <Link to={`/academy/code/${t.id}`} className="flex items-center gap-3 px-3.5 py-2.5">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${s?.solved ? 'bg-green-600 text-white' : s ? 'bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{s?.solved ? '✓' : i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{t.title}</span>
                  <span className="text-xs text-slate-500">{LEVEL_ICON[t.level]} {LEVEL_NAME[t.level]} · {topic?.icon} {topic?.title}{s && !s.solved ? ` · пройдено ${s.passed}/${t.tests.length}` : ''}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}

export function CodeTaskRoute() {
  const id = useParams().id!
  return <CodeTaskScreen key={id} id={id} />
}

function CodeTaskScreen({ id }: { id: string }) {
  const t = CODE_TASKS.find((x) => x.id === id)
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const runner = useRef<PythonRunner | null>(null)
  const results = useRef<TestResult[]>([])
  const [state, setState] = useState<RunnerState>('loading')
  const [res, setRes] = useState<TestResult[] | null>(null)
  const [stderr, setStderr] = useState('')
  const [showSol, setShowSol] = useState(0)
  const [solved, setSolved] = useState(false)

  useEffect(() => {
    if (!t) return
    let live = true
    db.codeSolutions.get(t.id).then((s) => {
      if (!live) return
      setSolved(!!s?.solved)
      const dark = document.documentElement.classList.contains('dark')
      view.current = new EditorView({
        parent: host.current!,
        state: EditorState.create({
          doc: s?.code ?? t.starter ?? '',
          extensions: [basicSetup, python(), EditorView.theme({ '&': { fontSize: '15px' }, '.cm-scroller': { minHeight: '200px', maxHeight: '50vh' } }), ...(dark ? [oneDark] : [])],
        }),
      })
    })
    runner.current = new PythonRunner({
      onState: (s) => setState(s),
      onOutput: (text, kind) => {
        if (kind === 'err') { setStderr((e) => e + text); return }
        if (kind !== 'out') return
        for (const line of text.split('\n')) {
          const r = parseResult(line)
          if (r) { results.current = [...results.current, r]; setRes(results.current) }
        }
      },
    })
    return () => { live = false; view.current?.destroy(); view.current = null; runner.current?.dispose() }
  }, [t])

  if (!t) return <p>Нет такой задачи.</p>

  const check = async () => {
    const code = view.current?.state.doc.toString() ?? ''
    if (!runner.current || state !== 'ready') return
    results.current = []
    setRes([])
    setStderr('')
    await runner.current.run(buildHarness(code, t.tests, t.tol))
    const passed = results.current.filter((r) => r.ok).length
    const ok = passed === t.tests.length
    const old = await db.codeSolutions.get(t.id)
    await db.codeSolutions.put({ id: t.id, code, solved: ok || !!old?.solved, passed, attempts: (old?.attempts ?? 0) + 1, date: todayISO() })
    recordTourCode(t.id, passed, t.tests.length)
    recordDistrictCode(t.id, passed, t.tests.length)
    if (ok) setSolved(true)
    await markActivity('practiced')
  }

  const firstFail = res?.find((r) => !r.ok)
  const allOk = res && res.length === t.tests.length && res.every((r) => r.ok)
  const topic = QUIZ_TOPICS.find((x) => x.id === t.topic)
  const idx = CODE_TASKS.indexOf(t)
  const next = CODE_TASKS[idx + 1]
  const inTour = tourHas(t.id) || districtHas(t.id)
  return (
    <>
      <Link to="/academy/code" className={back}>← Задачи с кодом</Link>
      <TourBanner id={t.id} />
      <DistrictBanner id={t.id} />
      <h1 className="mt-1 text-xl font-bold">{t.title} {solved && '✅'}</h1>
      <p className="mb-3 text-xs text-slate-500">{LEVEL_ICON[t.level]} {LEVEL_NAME[t.level]} · {topic?.icon} {topic?.title} · тестов: {t.tests.length}</p>
      <Md text={t.statement} className="md text-[15px]" />
      {!inTour && <Terms text={t.statement} className="mt-2" />}
      <p className="mb-1 mt-3 text-sm font-bold text-slate-500">Пример ввода</p>
      <Code code={t.tests[0].in.trimEnd()} />
      <p className="mb-1 mt-2 text-sm font-bold text-slate-500">Пример вывода</p>
      <Code code={t.tests[0].out.trimEnd()} />

      <div ref={host} className="mt-4 overflow-hidden rounded-xl ring-1 ring-slate-300 dark:ring-slate-700" />
      <button type="button" onClick={check} disabled={state !== 'ready'}
        className="sticky bottom-20 mt-3 w-full rounded-2xl bg-blue-700 py-3 font-bold text-white disabled:opacity-50">
        {state === 'loading' ? '⏳ Загружаю Python…' : state === 'running' ? `⏳ Тесты: ${res?.length ?? 0}/${t.tests.length}` : state === 'error' ? 'Python не загрузился' : '▶ Проверить на тестах'}
      </button>
      {state === 'running' && <button type="button" onClick={() => runner.current?.stop()} className="mt-2 w-full rounded-xl py-2 text-sm font-semibold ring-1 ring-slate-300 dark:ring-slate-700">⛔ Остановить (если зациклилось)</button>}

      {res && res.length > 0 && (
        <section className="mt-4">
          <div className="mb-2 flex flex-wrap gap-1">
            {res.map((r) => <span key={r.i} title={`тест ${r.i + 1}`} className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold ${r.ok ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>{r.i + 1}</span>)}
          </div>
          {allOk && <p className="rounded-xl bg-green-50 p-3 font-semibold text-green-800 dark:bg-green-950 dark:text-green-300">✓ Все тесты пройдены! +{XP.code} опыта</p>}
          {firstFail && state !== 'running' && (
            <div className="rounded-xl bg-red-50 p-3 text-sm dark:bg-red-950/60">
              <p className="mb-1 font-bold text-red-800 dark:text-red-300">Тест {firstFail.i + 1}: {firstFail.err ? 'ошибка выполнения' : 'неверный ответ'}</p>
              {firstFail.err && <pre className="mb-2 whitespace-pre-wrap font-mono text-xs">{firstFail.err}</pre>}
              {t.tests[firstFail.i].in.length < 400 && <><p className="font-semibold">Ввод:</p><pre className="mb-1 whitespace-pre-wrap font-mono text-xs">{t.tests[firstFail.i].in}</pre></>}
              {t.tests[firstFail.i].out.length < 400 && <><p className="font-semibold">Ожидалось:</p><pre className="mb-1 whitespace-pre-wrap font-mono text-xs">{t.tests[firstFail.i].out}</pre></>}
              <p className="font-semibold">Твой вывод:</p><pre className="whitespace-pre-wrap font-mono text-xs">{firstFail.out.slice(0, 400) || '(пусто)'}</pre>
              <div className="mt-2 rounded-lg bg-white/70 p-2 dark:bg-slate-900/60">
                <p className="font-bold">🔎 Что, скорее всего, не так</p>
                {codeHints(t.tests[firstFail.i].out, firstFail.out, firstFail.err).map((h, k) => <Md key={k} text={h} className="mt-1" />)}
              </div>
            </div>
          )}
        </section>
      )}
      {stderr && <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-900 p-3 font-mono text-xs text-red-300">{stderr}</pre>}
      {!inTour && !allOk && <AiHelp mode="hint" build={() => {
        const code = view.current?.state.doc.toString() ?? ''
        const f = firstFail ? `\n\nПервый непройденный тест ${firstFail.i + 1}${firstFail.err ? `, ошибка: ${firstFail.err}` : ''}.\nВвод:\n${t.tests[firstFail.i].in.slice(0, 600)}\nОжидалось:\n${t.tests[firstFail.i].out.slice(0, 300)}\nВывод ученика:\n${firstFail.out.slice(0, 300)}` : ''
        return `Задача «${t.title}».\n${t.statement}\n\nКод ученика:\n\`\`\`python\n${code}\n\`\`\`${f}`
      }} />}

      {!inTour && <section className="mt-6">
        {solved || showSol === 2 ? (
          <>
            <h2 className="mb-1 text-lg font-bold">Разбор</h2>
            <Md text={t.why} className="md" />
            <p className="mb-1 mt-3 text-sm font-bold text-slate-500">Эталонное решение</p>
            <Code code={t.solution} />
          </>
        ) : (
          <button type="button" onClick={() => setShowSol((s) => s + 1)} className="w-full rounded-xl py-3 font-semibold ring-1 ring-slate-300 dark:ring-slate-700">
            {showSol === 0 ? '🔑 Разбор и решение' : 'Точно? Сначала попробуй ещё раз — так запоминается лучше. Нажми ещё раз, чтобы открыть'}
          </button>
        )}
        {next && <Link to={`/academy/code/${next.id}`} className="mt-3 block rounded-xl py-3 text-center font-semibold ring-1 ring-slate-300 dark:ring-slate-700">Следующая: {next.title} →</Link>}
      </section>}
    </>
  )
}
