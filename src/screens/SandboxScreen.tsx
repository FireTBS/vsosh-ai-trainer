import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { EditorView, basicSetup } from 'codemirror'
import { keymap } from '@codemirror/view'
import { EditorState } from '@codemirror/state'
import { python } from '@codemirror/lang-python'
import { oneDark } from '@codemirror/theme-one-dark'
import { db, newId } from '../db/db'
import Card from '../components/Card'
import { TEMPLATES } from '../data/pythonTemplates'
import { PythonRunner, type RunnerState } from '../lib/python'

const btn = 'rounded-xl px-4 py-2 font-semibold disabled:opacity-40'

type Line = { text: string; kind: 'out' | 'err' | 'info' }

export default function SandboxScreen() {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const runner = useRef<PythonRunner | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const runRef = useRef<() => void>(() => {})
  const [state, setState] = useState<RunnerState>('loading')
  const [info, setInfo] = useState('')
  const [output, setOutput] = useState<Line[]>([])
  const [scriptId, setScriptId] = useState<string | null>(null)
  const [name, setName] = useState('Новый скрипт')
  const [saved, setSaved] = useState('')
  const scripts = useLiveQuery(() => db.scripts.orderBy('updatedAt').reverse().toArray())

  useEffect(() => {
    const dark = document.documentElement.classList.contains('dark')
    view.current = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: TEMPLATES[2].code,
        extensions: [
          basicSetup,
          python(),
          keymap.of([{ key: 'Mod-Enter', run: () => { runRef.current(); return true } }]),
          EditorView.theme({ '&': { fontSize: '15px' }, '.cm-scroller': { minHeight: '240px', maxHeight: '55vh' } }),
          ...(dark ? [oneDark] : []),
        ],
      }),
    })
    setName(TEMPLATES[2].name)
    runner.current = new PythonRunner({
      onState: (s, i) => { setState(s); if (i) setInfo(i) },
      onOutput: (text, kind) => setOutput((o) => [...o, { text, kind: kind === 'result' ? 'out' : kind }]),
    })
    return () => { view.current?.destroy(); runner.current?.dispose() }
  }, [])

  const code = () => view.current?.state.doc.toString() ?? ''
  const setCode = (c: string) => view.current?.dispatch({ changes: { from: 0, to: view.current.state.doc.length, insert: c } })

  const run = () => {
    if (state !== 'ready') return
    setOutput([])
    runner.current?.run(code())
  }
  runRef.current = run

  const save = async () => {
    const id = scriptId ?? newId()
    await db.scripts.put({ id, name: name.trim() || 'Без названия', code: code(), updatedAt: new Date().toISOString() })
    setScriptId(id)
    setSaved('Сохранено')
    setTimeout(() => setSaved(''), 1500)
  }

  const statusText =
    state === 'loading' ? 'Загружаю Python… (первый раз может занять до минуты)'
    : state === 'running' ? 'Выполняется…'
    : state === 'error' ? `Ошибка загрузки Python: ${info}`
    : `Готово · ${info}`

  return (
    <>
      <h1 className="mb-1 text-2xl font-bold">Песочница Python</h1>
      <p className="mb-3 text-sm text-slate-600 dark:text-slate-400" aria-live="polite">{statusText}</p>

      <div className="mb-2 flex flex-wrap gap-2">
        <select aria-label="Шаблон" className="flex-1 rounded-lg border border-slate-300 px-2 py-2 dark:border-slate-700 dark:bg-slate-800"
          value="" onChange={(e) => {
            const t = TEMPLATES[Number(e.target.value)]
            if (t) { setCode(t.code); setName(t.name); setScriptId(null) }
          }}>
          <option value="">Шаблон…</option>
          {TEMPLATES.map((t, i) => <option key={t.name} value={i}>{t.name}</option>)}
        </select>
        <button type="button" className={`${btn} bg-slate-200 dark:bg-slate-800`} onClick={() => fileRef.current?.click()}>
          Загрузить файл
        </button>
        <input ref={fileRef} type="file" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0]
          if (f) {
            runner.current?.addFile(f.name, await f.arrayBuffer())
            setOutput((o) => [...o, { text: `📄 Файл «${f.name}» доступен: pd.read_csv("${f.name}")\n`, kind: 'info' }])
          }
          e.target.value = ''
        }} />
      </div>

      <div ref={host} className="overflow-hidden rounded-xl ring-1 ring-slate-300 dark:ring-slate-700" />

      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" onClick={run} disabled={state !== 'ready'} className={`${btn} bg-blue-700 py-3 text-white`}>
          ▶ Запустить
        </button>
        <button type="button" onClick={() => runner.current?.stop()} disabled={state !== 'running'} className={`${btn} bg-red-700 py-3 text-white`}>
          ■ Стоп
        </button>
      </div>
      <p className="mt-1 text-xs text-slate-500">Ctrl/Cmd + Enter — запуск. Стоп прерывает даже бесконечный цикл.</p>

      <pre aria-label="Вывод" aria-live="polite"
        className="mt-3 max-h-80 min-h-24 overflow-auto rounded-xl bg-slate-900 p-3 text-sm whitespace-pre-wrap text-slate-100">
        {output.length === 0 ? <span className="text-slate-500">Здесь будет вывод</span>
          : output.map((l, i) => (
            <span key={i} className={l.kind === 'err' ? 'text-red-300' : l.kind === 'info' ? 'text-sky-300' : ''}>{l.text}</span>
          ))}
      </pre>

      <Card title="Мои скрипты">
        <div className="mb-3 flex gap-2">
          <input aria-label="Название скрипта" value={name} onChange={(e) => setName(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <button type="button" onClick={save} className={`${btn} bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900`}>
            {saved || 'Сохранить'}
          </button>
        </div>
        {scripts && scripts.length === 0 && <p className="text-sm text-slate-600 dark:text-slate-400">Сохранённых скриптов пока нет.</p>}
        <ul className="space-y-1">
          {scripts?.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-2">
              <button type="button" className={`truncate text-left underline ${s.id === scriptId ? 'font-semibold' : ''}`}
                onClick={() => { setCode(s.code); setName(s.name); setScriptId(s.id) }}>
                {s.name}
              </button>
              <span className="shrink-0 text-xs text-slate-500">{s.updatedAt.slice(0, 10)}</span>
              <button type="button" aria-label={`Удалить ${s.name}`} className="px-2 text-red-700 dark:text-red-400"
                onClick={() => { db.scripts.delete(s.id); if (s.id === scriptId) setScriptId(null) }}>✕</button>
            </li>
          ))}
        </ul>
      </Card>

      <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
        C++ здесь не запускается. Для C++ и проверки решений используй{' '}
        <a href="https://contest.yandex.ru" target="_blank" rel="noreferrer" className="text-blue-700 underline dark:text-blue-400">Яндекс Контест</a> или{' '}
        <a href="https://codeforces.com" target="_blank" rel="noreferrer" className="text-blue-700 underline dark:text-blue-400">Codeforces</a>.
      </p>
    </>
  )
}
