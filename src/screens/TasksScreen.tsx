import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { db, newId } from '../db/db'
import { recordAttempt } from '../db/actions'
import type { AttemptResult, Task, Topic } from '../db/types'
import Card from '../components/Card'
import { saveFile } from '../lib/native'
import { STARTER_SOURCE, starterTasks } from '../data/starterTasks'
import { BLOCKS } from '../data/topics'
import {
  CSV_TEMPLATE,
  type TaskFilter,
  type TaskStatus,
  filterTasks,
  randomWeakTask,
  taskStatus,
  tasksFromCSV,
} from '../lib/tasks'

const input = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800'
const btn = 'rounded-xl px-4 py-2 font-semibold'

const STATUS: Record<TaskStatus, { label: string; cls: string }> = {
  new: { label: 'не решал', cls: 'bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-100' },
  solved: { label: 'решил', cls: 'bg-emerald-200 text-emerald-900 dark:bg-emerald-800 dark:text-emerald-50' },
  hint: { label: 'с подсказкой', cls: 'bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-100' },
  failed: { label: 'не решил', cls: 'bg-red-100 text-red-900 dark:bg-red-900/60 dark:text-red-100' },
}


function ResultForm({ task, onDone }: { task: Task; onDone: () => void }) {
  const [result, setResult] = useState<AttemptResult>('solved')
  const [minutes, setMinutes] = useState(30)
  const [note, setNote] = useState('')
  const options: [AttemptResult, string][] = [['solved', 'Решил'], ['hint', 'С подсказкой'], ['failed', 'Не решил']]
  return (
    <div className="mt-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
      <div className="mb-2 grid grid-cols-3 gap-1" role="group" aria-label="Результат">
        {options.map(([r, label]) => (
          <button key={r} type="button" aria-pressed={result === r} onClick={() => setResult(r)}
            className={`rounded-lg py-2 text-sm ${result === r ? 'bg-blue-700 font-semibold text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
            {label}
          </button>
        ))}
      </div>
      <label className="mb-1 block text-sm" htmlFor={`min-${task.id}`}>Минут потрачено</label>
      <input id={`min-${task.id}`} type="number" min={1} max={600} className={input} value={minutes} onChange={(e) => setMinutes(Number(e.target.value) || 0)} />
      <label className="mt-2 mb-1 block text-sm" htmlFor={`note-${task.id}`}>Заметка</label>
      <input id={`note-${task.id}`} className={input} value={note} onChange={(e) => setNote(e.target.value)} />
      <button type="button" className={`${btn} mt-3 w-full bg-blue-700 text-white`}
        onClick={async () => { await recordAttempt({ taskId: task.id, result, minutes, note }); onDone() }}>
        Сохранить результат
      </button>
    </div>
  )
}

function TaskCard({ task, topics, status, highlight }: { task: Task; topics: Map<string, Topic>; status: TaskStatus; highlight?: boolean }) {
  const [open, setOpen] = useState(false)
  const title = [task.source, task.year, task.stage, task.grade ? `${task.grade} кл.` : ''].filter(Boolean).join(' · ') || task.url
  return (
    <li className={`rounded-xl bg-white p-3 ring-1 dark:bg-slate-900 ${highlight ? 'ring-2 ring-blue-600' : 'ring-slate-200 dark:ring-slate-800'}`}>
      <div className="flex items-start justify-between gap-2">
        <a href={task.url} target="_blank" rel="noreferrer" className="font-medium text-blue-700 underline dark:text-blue-400">{title}</a>
        <span className={`shrink-0 rounded px-2 py-0.5 text-xs ${STATUS[status].cls}`}>{STATUS[status].label}</span>
      </div>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Сложность {task.difficulty}/5
        {task.topicIds.length > 0 && ' · ' + task.topicIds.map((id) => topics.get(id)?.name ?? id).join(', ')}
      </p>
      {task.notes && <p className="mt-1 text-sm">{task.notes}</p>}
      <div className="mt-2 flex gap-3 text-sm">
        <button type="button" className="text-blue-700 underline dark:text-blue-400" onClick={() => setOpen(!open)} aria-expanded={open}>
          Отметить результат
        </button>
        <button type="button" className="text-red-700 underline dark:text-red-400" onClick={() => db.tasks.delete(task.id)}>
          Удалить
        </button>
      </div>
      {open && <ResultForm task={task} onDone={() => setOpen(false)} />}
    </li>
  )
}

function AddTaskForm({ topics, onDone }: { topics: Topic[]; onDone: () => void }) {
  const [t, setT] = useState({ source: '', year: '', stage: '', url: '', difficulty: 3, topicId: '', notes: '' })
  const ok = /^https?:\/\//i.test(t.url)
  return (
    <Card title="Новая задача">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input aria-label="Источник" placeholder="Источник (например, ВсОШ ИИ)" className={input} value={t.source} onChange={(e) => setT({ ...t, source: e.target.value })} />
        <input aria-label="Год" placeholder="Год" inputMode="numeric" className={input} value={t.year} onChange={(e) => setT({ ...t, year: e.target.value })} />
        <input aria-label="Этап" placeholder="Этап" className={input} value={t.stage} onChange={(e) => setT({ ...t, stage: e.target.value })} />
        <select aria-label="Сложность" className={input} value={t.difficulty} onChange={(e) => setT({ ...t, difficulty: Number(e.target.value) })}>
          {[1, 2, 3, 4, 5].map((d) => <option key={d} value={d}>Сложность {d}</option>)}
        </select>
        <input aria-label="Ссылка" placeholder="https://…" className={`${input} sm:col-span-2`} value={t.url} onChange={(e) => setT({ ...t, url: e.target.value })} />
        <select aria-label="Тема" className={`${input} sm:col-span-2`} value={t.topicId} onChange={(e) => setT({ ...t, topicId: e.target.value })}>
          <option value="">Тема…</option>
          {topics.map((x) => <option key={x.id} value={x.id}>{x.blockId}. {x.name}</option>)}
        </select>
        <input aria-label="Заметка" placeholder="Заметка" className={`${input} sm:col-span-2`} value={t.notes} onChange={(e) => setT({ ...t, notes: e.target.value })} />
      </div>
      <button type="button" disabled={!ok} className={`${btn} mt-3 w-full bg-blue-700 text-white disabled:opacity-40`}
        onClick={async () => {
          await db.tasks.add({
            id: newId(), source: t.source, year: Number(t.year) || null, stage: t.stage, grade: null,
            topicIds: t.topicId ? [t.topicId] : [], difficulty: t.difficulty as Task['difficulty'], url: t.url, notes: t.notes,
          })
          onDone()
        }}>
        Сохранить
      </button>
    </Card>
  )
}

export default function TasksScreen() {
  const topics = useLiveQuery(() => db.topics.toArray())
  const tasks = useLiveQuery(() => db.tasks.toArray())
  const attempts = useLiveQuery(() => db.attempts.toArray())
  const [params] = useSearchParams()
  const [filter, setFilter] = useState<TaskFilter>({
    query: '', blockId: '', topicId: params.get('topic') ?? '', difficulty: null, status: '',
  })
  const [importMsg, setImportMsg] = useState<{ text: string; errors: string[] } | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [pickMsg, setPickMsg] = useState('')
  const [adding, setAdding] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const topicMap = useMemo(() => new Map((topics ?? []).map((t) => [t.id, t])), [topics])
  const shown = useMemo(
    () => (topics && tasks && attempts ? filterTasks(tasks, topics, attempts, filter) : []),
    [topics, tasks, attempts, filter],
  )
  if (!topics || !tasks || !attempts) return null

  const onImport = async (file: File) => {
    const t0 = performance.now()
    const { tasks: parsed, errors } = tasksFromCSV(await file.text(), topics, newId)
    await db.tasks.bulkAdd(parsed)
    const ms = Math.round(performance.now() - t0)
    setImportMsg({ text: `Импортировано задач: ${parsed.length} за ${ms} мс.`, errors })
  }

  const pickRandom = () => {
    const r = randomWeakTask(tasks, topics, attempts)
    if (!r) {
      setPicked(null)
      setPickMsg('Нет нерешённых задач по слабым темам. Добавь задачи в банк.')
      return
    }
    setFilter({ query: '', blockId: '', topicId: '', difficulty: null, status: '' })
    setPicked(r.task.id)
    setPickMsg(`Тема: ${r.topic.name} (уровень ${r.topic.level}).`)
  }

  const pickedTask = picked ? tasks.find((t) => t.id === picked) : undefined
  const sortedTopics = [...topics].sort((a, b) => a.blockId.localeCompare(b.blockId) || a.name.localeCompare(b.name))

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Банк задач</h1>
      <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
        Здесь хранятся только ссылки и метаданные, без текстов условий. Решаешь на сайте источника, результат отмечаешь здесь.
      </p>

      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button type="button" onClick={pickRandom} className={`${btn} bg-blue-700 text-white sm:col-span-2`}>🎲 Случайная задача по слабой теме</button>
        <button type="button" onClick={() => setAdding(!adding)} className={`${btn} bg-slate-200 dark:bg-slate-800`}>+ Добавить задачу</button>
        <button type="button" onClick={() => fileRef.current?.click()} className={`${btn} bg-slate-200 dark:bg-slate-800`}>Импорт CSV</button>
        <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = '' }} />
      </div>
      <p className="mb-4 text-sm">
        <button type="button" className="text-blue-700 underline dark:text-blue-400" onClick={() => saveFile('shablon-zadach.csv', '\uFEFF' + CSV_TEMPLATE, 'text/csv;charset=utf-8')}>
          Скачать шаблон CSV
        </button>
      </p>

      {(() => {
        const have = new Set(tasks.map((t) => t.id))
        const missing = starterTasks().filter((t) => !have.has(t.id))
        if (missing.length === 0) return null
        const fresh = !tasks.some((t) => t.source === STARTER_SOURCE)
        return (
          <Card title={fresh ? 'Стартовый набор' : 'Новые задачи в стартовом наборе'}>
            <p className="mb-2 text-sm text-slate-600 dark:text-slate-400">
              {fresh
                ? `${missing.length} задач ВсОШ по ИИ: районный этап СПб 2025/26, региональный и заключительный 2025/26. Ссылки на официальные условия и разборы, темы и сложность.`
                : `Ещё ${missing.length} задач (районный этап СПб 2025/26 — тот же формат, что 9 декабря).`}
            </p>
            <button type="button" className={`${btn} w-full bg-blue-700 text-white`}
              onClick={async () => { await db.tasks.bulkAdd(missing); setImportMsg({ text: `Добавлено задач: ${missing.length}.`, errors: [] }) }}>
              Добавить {missing.length} задач
            </button>
          </Card>
        )
      })()}

      {importMsg && (
        <Card>
          <p>{importMsg.text}</p>
          {importMsg.errors.length > 0 && (
            <details className="mt-2 text-sm text-amber-800 dark:text-amber-300">
              <summary>Предупреждений: {importMsg.errors.length}</summary>
              <ul className="list-disc pl-5">{importMsg.errors.slice(0, 50).map((e, i) => <li key={i}>{e}</li>)}</ul>
            </details>
          )}
        </Card>
      )}

      {adding && <AddTaskForm topics={sortedTopics} onDone={() => setAdding(false)} />}

      {(pickedTask || pickMsg) && (
        <Card title="Случайная задача">
          <p className="mb-2 text-sm">{pickMsg}</p>
          {pickedTask && (
            <ul><TaskCard task={pickedTask} topics={topicMap} status={taskStatus(pickedTask.id, attempts)} highlight /></ul>
          )}
        </Card>
      )}

      <Card title="Фильтры">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input type="search" aria-label="Поиск" placeholder="Поиск: источник, год, заметка" className={`${input} sm:col-span-2`}
            value={filter.query} onChange={(e) => setFilter({ ...filter, query: e.target.value })} />
          <select aria-label="Блок" className={input} value={filter.blockId} onChange={(e) => setFilter({ ...filter, blockId: e.target.value })}>
            <option value="">Все блоки</option>
            {Object.entries(BLOCKS).map(([id, name]) => <option key={id} value={id}>{id}. {name}</option>)}
          </select>
          <select aria-label="Тема" className={input} value={filter.topicId} onChange={(e) => setFilter({ ...filter, topicId: e.target.value })}>
            <option value="">Все темы</option>
            {sortedTopics.map((t) => <option key={t.id} value={t.id}>{t.blockId}. {t.name}</option>)}
          </select>
          <select aria-label="Сложность" className={input} value={filter.difficulty ?? ''}
            onChange={(e) => setFilter({ ...filter, difficulty: e.target.value ? Number(e.target.value) : null })}>
            <option value="">Любая сложность</option>
            {[1, 2, 3, 4, 5].map((d) => <option key={d} value={d}>Сложность {d}</option>)}
          </select>
          <select aria-label="Статус" className={input} value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value as TaskStatus | '' })}>
            <option value="">Любой статус</option>
            {(Object.keys(STATUS) as TaskStatus[]).map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
          </select>
        </div>
      </Card>

      <p className="mb-2 text-sm text-slate-600 dark:text-slate-400">Показано {shown.length} из {tasks.length}</p>
      {tasks.length === 0 && (
        <Card>
          <p>Банк пока пуст. Добавь задачу вручную или импортируй CSV по шаблону. Варианты прошлых лет есть на <a className="text-blue-700 underline dark:text-blue-400" href="https://vsosh.yandex.ru/ai" target="_blank" rel="noreferrer">vsosh.yandex.ru/ai</a>.</p>
        </Card>
      )}
      <ul className="space-y-2">
        {shown.slice(0, 200).map((t) => (
          <TaskCard key={t.id} task={t} topics={topicMap} status={taskStatus(t.id, attempts)} />
        ))}
      </ul>
    </>
  )
}
