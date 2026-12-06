import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db, newId } from '../db/db'
import { recordAttempt } from '../db/actions'
import type { Session, Task } from '../db/types'
import Card from '../components/Card'
import TaskPicker, { taskTitle } from '../components/TaskPicker'
import ResultsForm, { type TaskResult } from '../components/ResultsForm'
import { elapsedMinutes, formatDuration, isRunning, remainingMs } from '../lib/session'

const btn = 'w-full rounded-xl px-4 py-3 font-semibold'

/** Активный тур: запущен и не завершён, либо завершён без записанных результатов. */
export function useActiveMock() {
  return useLiveQuery(async () => {
    const all = await db.sessions.where('type').equals('mock').toArray()
    return all.find((s) => isRunning(s) || (s.endedAt && !s.resultsSaved)) ?? null
  })
}

export function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    // при возврате на вкладку сразу обновляем время
    const onVis = () => setNow(Date.now())
    document.addEventListener('visibilitychange', onVis)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis) }
  }, [active])
  return now
}

function Setup({ tasks }: { tasks: Task[] }) {
  const topics = useLiveQuery(() => db.topics.toArray())
  const topicMap = useMemo(() => new Map((topics ?? []).map((t) => [t.id, t])), [topics])
  const [selected, setSelected] = useState<string[]>([])
  const [hours, setHours] = useState(3)
  const start = async () => {
    const s: Session = {
      id: newId(), type: 'mock', taskIds: selected, plannedMinutes: Math.round(hours * 60),
      startedAt: new Date().toISOString(), endedAt: null, totalScore: null, notes: '',
    }
    await db.sessions.add(s)
  }
  return (
    <>
      <Card title="1. Выбери задачи">
        {tasks.length === 0
          ? <p>Банк задач пуст. Сначала добавь задачи на экране «Задачи».</p>
          : <TaskPicker tasks={tasks} topics={topicMap} selected={selected} onChange={setSelected} />}
        <p className="mt-2 text-sm">Выбрано: {selected.length}</p>
      </Card>
      <Card title="2. Длительность">
        <label className="flex items-center gap-2">
          <input type="number" min={0.25} max={8} step={0.25} value={hours} onChange={(e) => setHours(Number(e.target.value) || 0)}
            className="w-24 rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800" aria-label="Длительность в часах" />
          часа
        </label>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Точная длительность туров регионального и заключительного этапов 2026/27 не опубликована. 3 часа — значение по умолчанию, меняй под реальный формат.
        </p>
      </Card>
      <button type="button" disabled={selected.length === 0 || hours <= 0} onClick={start} className={`${btn} bg-blue-700 text-white disabled:opacity-40`}>
        Начать тур
      </button>
    </>
  )
}

function Running({ session, tasks }: { session: Session; tasks: Task[] }) {
  const now = useNow(true)
  const left = remainingMs(session, now)
  useEffect(() => {
    const old = document.title
    document.title = left > 0 ? `⏱ ${formatDuration(left)} · Тур` : '⏰ Время вышло'
    return () => { document.title = old }
  }, [left])
  const finish = () => db.sessions.update(session.id, { endedAt: new Date().toISOString() })
  const cancel = () => { if (window.confirm('Отменить тур без сохранения?')) db.sessions.delete(session.id) }
  return (
    <>
      <section aria-live="polite" className={`mb-4 rounded-2xl p-5 text-center text-white ${left > 0 ? 'bg-blue-700' : 'bg-red-700'}`}>
        <p className="text-sm opacity-90">{left > 0 ? 'Осталось' : 'Время вышло'}</p>
        <p className="font-mono text-5xl font-bold tabular-nums">{formatDuration(left)}</p>
        <p className="mt-1 text-sm opacity-90">из {formatDuration(session.plannedMinutes * 60_000)}</p>
      </section>
      <Card title="Задачи тура">
        <ol className="list-decimal space-y-1 pl-6">
          {tasks.map((t) => (
            <li key={t.id}><a href={t.url} target="_blank" rel="noreferrer" className="text-blue-700 underline dark:text-blue-400">{taskTitle(t)}</a></li>
          ))}
        </ol>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Таймер идёт, даже если закрыть вкладку: время считается от момента старта.</p>
      </Card>
      <button type="button" onClick={finish} className={`${btn} mb-2 bg-blue-700 text-white`}>Завершить и ввести результаты</button>
      <button type="button" onClick={cancel} className={`${btn} bg-slate-200 dark:bg-slate-800`}>Отменить тур</button>
    </>
  )
}

function Results({ session, tasks }: { session: Session; tasks: Task[] }) {
  const [res, setRes] = useState<Record<string, TaskResult>>({})
  const [score, setScore] = useState('')
  const [notes, setNotes] = useState('')
  const navigate = useNavigate()
  const ready = tasks.every((t) => res[t.id]?.result)
  const hasErrors = tasks.some((t) => res[t.id]?.result && res[t.id].result !== 'solved')
  const save = async (toDiary: boolean) => {
    const date = (session.startedAt ?? new Date().toISOString()).slice(0, 10)
    const errorAttempts: string[] = []
    for (const t of tasks) {
      const r = res[t.id]
      if (!r?.result) continue
      const a = await recordAttempt({ taskId: t.id, result: r.result, minutes: r.minutes, note: 'тур', date })
      if (a.result !== 'solved') errorAttempts.push(a.id)
    }
    await db.sessions.update(session.id, { resultsSaved: true, totalScore: score === '' ? null : Number(score), notes })
    // тур засчитывается во время олимпиад
    const end = session.endedAt ?? new Date().toISOString()
    await db.timeLog.add({ id: newId(), track: 'olymp', date, startedAt: session.startedAt ?? end, endedAt: end, minutes: elapsedMinutes(session), label: 'тур' })
    if (toDiary && errorAttempts.length > 0) navigate(`/errors?attempts=${errorAttempts.join(',')}`)
  }
  return (
    <>
      <Card title="Результаты тура">
        <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">Тур длился {elapsedMinutes(session)} мин. Отметь результат по каждой задаче.</p>
        <ResultsForm tasks={tasks} value={res} onChange={setRes} />
        <label className="mt-3 block text-sm font-medium" htmlFor="score">Общий балл (по критериям варианта)</label>
        <input id="score" type="number" inputMode="decimal" value={score} onChange={(e) => setScore(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
        <label className="mt-3 block text-sm font-medium" htmlFor="notes">Заметки о туре</label>
        <textarea id="notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
      </Card>
      <button type="button" disabled={!ready || !hasErrors} onClick={() => save(true)} className={`${btn} mb-2 bg-blue-700 text-white disabled:opacity-40`}>
        Сохранить и записать ошибки в дневник
      </button>
      <button type="button" disabled={!ready} onClick={() => save(false)} className={`${btn} bg-slate-200 disabled:opacity-40 dark:bg-slate-800`}>
        Сохранить результаты
      </button>
    </>
  )
}

function History() {
  const done = useLiveQuery(() => db.sessions.where('type').equals('mock').filter((s) => !!s.resultsSaved).reverse().sortBy('startedAt'))
  if (!done || done.length === 0) return null
  return (
    <Card title="Прошлые туры">
      <ul className="space-y-1">
        {done.map((s) => (
          <li key={s.id} className="flex justify-between">
            <span>{s.startedAt?.slice(0, 10)} · {s.taskIds.length} задач · {elapsedMinutes(s)} мин</span>
            <span className="font-semibold">{s.totalScore ?? '—'}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export default function MockScreen() {
  const active = useActiveMock()
  const tasks = useLiveQuery(() => db.tasks.toArray())
  if (active === undefined || !tasks) return null
  const sessionTasks = active ? (active.taskIds.map((id) => tasks.find((t) => t.id === id)).filter(Boolean) as Task[]) : []
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Тренировочный тур</h1>
      {!active && <><Setup tasks={tasks} /><div className="mt-4"><History /></div></>}
      {active && isRunning(active) && <Running session={active} tasks={sessionTasks} />}
      {active && !isRunning(active) && <Results session={active} tasks={sessionTasks} />}
    </>
  )
}
