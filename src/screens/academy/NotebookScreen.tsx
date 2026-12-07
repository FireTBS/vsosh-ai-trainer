// Ноутбук как Jupyter: ячейки делят переменные, у ячейки свой вывод и номер запуска.
// На заключительном этапе ML-тур идёт в Jupyter — здесь можно привыкнуть к работе ячейками.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PythonRunner, type RunnerState } from '../../lib/python'

interface Out { text: string; kind: 'out' | 'err' | 'info' | 'result' }
interface Cell { id: number; code: string; out: Out[]; n?: number }

const KEY = 'notebook-cells'
const NS = 'notebook'
const START: Cell[] = [
  { id: 1, code: '# Ячейки делят переменные: запусти по очереди\nimport numpy as np\nimport pandas as pd\nrs = np.random.RandomState(0)\ndf = pd.DataFrame({"x": rs.normal(size=200)})\ndf["y"] = 3 * df.x + 1 + rs.normal(scale=0.5, size=200)\ndf.head()', out: [] },
  { id: 2, code: '# Последнее выражение ячейки выводится само, как в Jupyter\ndf.describe()', out: [] },
  { id: 3, code: 'from sklearn.linear_model import LinearRegression\nm = LinearRegression().fit(df[["x"]], df.y)\nm.coef_, m.intercept_', out: [] },
]

function load(): Cell[] {
  try { const c = JSON.parse(localStorage.getItem(KEY) ?? ''); return Array.isArray(c) && c.length ? c : START } catch { return START }
}

export default function NotebookScreen() {
  const [cells, setCells] = useState<Cell[]>(load)
  const [state, setState] = useState<RunnerState>('loading')
  const [busy, setBusy] = useState<number | null>(null)
  const runner = useRef<PythonRunner | null>(null)
  const current = useRef<number | null>(null)
  const counter = useRef(0)
  const file = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<string[]>([])

  useEffect(() => {
    runner.current = new PythonRunner({
      onState: (s) => setState(s),
      onOutput: (text, kind) => {
        const id = current.current
        if (id === null) return
        setCells((cs) => cs.map((c) => (c.id === id ? { ...c, out: [...c.out, { text, kind }].slice(-200) } : c)))
      },
    })
    // файлы, переданные из пробного тура (CSV задачи I): кладём в файловую систему Python
    try {
      const pre = JSON.parse(localStorage.getItem('notebook-preload') ?? '[]') as { name: string; text: string }[]
      for (const f of pre) runner.current.addFile(f.name, new TextEncoder().encode(f.text).buffer as ArrayBuffer)
      if (pre.length) setFiles(pre.map((f) => f.name))
      localStorage.removeItem('notebook-preload')
    } catch { /* нет файлов */ }
    return () => runner.current?.dispose()
  }, [])
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(cells.map((c) => ({ ...c, out: c.out.slice(-50) })))) } catch { /* нет хранилища */ } }, [cells])

  const runCell = async (id: number) => {
    const c = cells.find((x) => x.id === id)
    if (!c || !runner.current) return false
    current.current = id
    setBusy(id)
    setCells((cs) => cs.map((x) => (x.id === id ? { ...x, out: [], n: undefined } : x)))
    const ok = await runner.current.run(c.code, NS)
    counter.current += 1
    const n = counter.current
    setCells((cs) => cs.map((x) => (x.id === id ? { ...x, n } : x)))
    setBusy(null)
    current.current = null
    return ok
  }
  const runAll = async () => {
    for (const c of cells) if (!(await runCell(c.id))) break
  }
  const restart = () => {
    runner.current?.stop()
    counter.current = 0
    setCells((cs) => cs.map((c) => ({ ...c, out: [], n: undefined })))
  }
  const add = (after: number) => {
    const id = Math.max(0, ...cells.map((c) => c.id)) + 1
    const i = cells.findIndex((c) => c.id === after)
    setCells([...cells.slice(0, i + 1), { id, code: '', out: [] }, ...cells.slice(i + 1)])
  }
  const remove = (id: number) => setCells(cells.length > 1 ? cells.filter((c) => c.id !== id) : cells)
  const move = (id: number, d: -1 | 1) => {
    const i = cells.findIndex((c) => c.id === id), j = i + d
    if (j < 0 || j >= cells.length) return
    const next = [...cells];[next[i], next[j]] = [next[j], next[i]]
    setCells(next)
  }
  const upload = async (f: File) => {
    runner.current?.addFile(f.name, await f.arrayBuffer())
    setFiles((x) => [...new Set([...x, f.name])])
  }

  const ready = state === 'ready' && busy === null
  return (
    <>
      <Link to="/academy" className="text-sm text-blue-700 underline dark:text-blue-400">← Академия</Link>
      <h1 className="mb-1 mt-1 text-[1.45rem]">📓 Ноутбук</h1>
      <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">Как Jupyter на заключительном этапе: переменные живут между ячейками, последнее выражение выводится само. Порядок запуска важен — номер в скобках показывает, какой по счёту была запущена ячейка.</p>
      <div className="sticky top-0 z-10 -mx-4 mb-3 flex flex-wrap gap-2 bg-slate-50/95 px-4 py-2 dark:bg-slate-950/95">
        <button type="button" onClick={runAll} disabled={!ready} className="rounded-xl bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">⏩ Запустить всё</button>
        <button type="button" onClick={restart} className="rounded-xl px-3 py-2 text-sm font-semibold ring-1 ring-slate-300 dark:ring-slate-700">🔄 Перезапустить ядро</button>
        <button type="button" onClick={() => file.current?.click()} className="rounded-xl px-3 py-2 text-sm font-semibold ring-1 ring-slate-300 dark:ring-slate-700">📎 CSV</button>
        <input ref={file} type="file" accept=".csv,.txt,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = '' }} />
        <span className="self-center text-xs text-slate-500">{state === 'loading' ? '⏳ Python загружается' : state === 'error' ? 'Python не загрузился' : busy !== null ? '⏳ выполняется' : '● ядро готово'}</span>
      </div>
      {files.length > 0 && <p className="mb-2 text-xs text-slate-500">Файлы: {files.join(', ')} — читай как <code>pd.read_csv("{files[0]}")</code></p>}
      <div className="space-y-3">
        {cells.map((c) => (
          <div key={c.id} className={`rounded-xl bg-white ring-1 dark:bg-slate-900 ${busy === c.id ? 'ring-2 ring-blue-600' : 'ring-slate-200 dark:ring-slate-800'}`}>
            <div className="flex items-center gap-1 border-b border-slate-100 px-2 py-1 text-xs text-slate-500 dark:border-slate-800">
              <span className="w-10 font-mono">[{busy === c.id ? '*' : c.n ?? ' '}]</span>
              <button type="button" onClick={() => void runCell(c.id)} disabled={!ready} className="rounded-lg bg-blue-700 px-2 py-1 font-semibold text-white disabled:opacity-40">▶</button>
              <span className="flex-1" />
              <button type="button" aria-label="Выше" onClick={() => move(c.id, -1)} className="px-2 py-1">↑</button>
              <button type="button" aria-label="Ниже" onClick={() => move(c.id, 1)} className="px-2 py-1">↓</button>
              <button type="button" aria-label="Добавить ячейку ниже" onClick={() => add(c.id)} className="px-2 py-1">＋</button>
              <button type="button" aria-label="Удалить ячейку" onClick={() => remove(c.id)} className="px-2 py-1">🗑</button>
            </div>
            <textarea value={c.code} spellCheck={false} autoCapitalize="off" autoCorrect="off"
              onChange={(e) => setCells(cells.map((x) => (x.id === c.id ? { ...x, code: e.target.value } : x)))}
              rows={Math.max(2, c.code.split('\n').length)}
              className="block w-full resize-y bg-transparent p-2 font-mono text-[13px] leading-snug outline-none" />
            {c.out.length > 0 && (
              <pre className="max-h-96 overflow-auto whitespace-pre-wrap border-t border-slate-100 p-2 font-mono text-xs dark:border-slate-800">
                {c.out.map((o, i) => <span key={i} className={o.kind === 'err' ? 'text-red-600 dark:text-red-400' : o.kind === 'info' ? 'text-slate-400' : o.kind === 'result' ? 'text-blue-800 dark:text-blue-300' : ''}>{o.text}</span>)}
              </pre>
            )}
          </div>
        ))}
      </div>
      <button type="button" onClick={() => add(cells[cells.length - 1].id)} className="mt-3 w-full rounded-xl py-3 font-semibold ring-1 ring-slate-300 dark:ring-slate-700">＋ Ячейка</button>
      <button type="button" onClick={() => { setCells(START); restart() }} className="mt-2 w-full py-2 text-sm text-slate-500 underline">Сбросить ноутбук к примеру</button>
    </>
  )
}
