import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { db, newId } from '../db/db'
import { recordAttempt } from '../db/actions'
import type { Attempt, BlockId, Session, Task, Topic, TopicLevel } from '../db/types'
import Card from '../components/Card'
import TaskPicker from '../components/TaskPicker'
import ResultsForm, { type TaskResult } from '../components/ResultsForm'
import { BLOCKS } from '../data/topics'
import { diagnosticLevels, pickDiagnosticTasks } from '../lib/session'
import { LEVEL_NAMES, weakTopics } from '../lib/topics'
import { todayISO } from '../lib/dates'

const btn = 'w-full rounded-xl px-4 py-3 font-semibold'

function SelfAssessment({ topics }: { topics: Topic[] }) {
  const [levels, setLevels] = useState<Record<BlockId, TopicLevel | ''>>({ A: '', B: '', C: '', D: '' })
  const [done, setDone] = useState(false)
  const apply = async () => {
    await db.transaction('rw', db.topics, async () => {
      for (const t of topics) {
        const l = levels[t.blockId]
        if (l !== '') await db.topics.update(t.id, { level: l })
      }
    })
    setDone(true)
  }
  return (
    <Card title="Быстрый старт: самооценка по блокам">
      <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
        Выставляет одинаковый уровень всем темам блока. Грубо, но быстро. Потом диагностика и задачи уточнят уровни по темам.
      </p>
      {(Object.keys(BLOCKS) as BlockId[]).map((b) => (
        <label key={b} className="mb-2 flex items-center justify-between gap-2">
          <span>{b}. {BLOCKS[b]}</span>
          <select value={levels[b]} onChange={(e) => { setDone(false); setLevels({ ...levels, [b]: e.target.value === '' ? '' : (Number(e.target.value) as TopicLevel) }) }}
            className="rounded-lg border border-slate-300 px-2 py-2 dark:border-slate-700 dark:bg-slate-800">
            <option value="">не менять</option>
            {LEVEL_NAMES.map((n, i) => <option key={i} value={i}>{i}: {n}</option>)}
          </select>
        </label>
      ))}
      <button type="button" onClick={apply} disabled={Object.values(levels).every((v) => v === '')}
        className={`${btn} mt-2 bg-slate-800 text-white disabled:opacity-40 dark:bg-slate-200 dark:text-slate-900`}>
        Применить
      </button>
      {done && <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-400">Готово. Уровни видны на экране <Link to="/topics" className="underline">«Темы»</Link>.</p>}
    </Card>
  )
}

function Setup({ tasks, topics }: { tasks: Task[]; topics: Topic[] }) {
  const topicMap = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics])
  const [selected, setSelected] = useState<string[]>([])
  const start = () => {
    const s: Session = {
      id: newId(), type: 'diagnostic', taskIds: selected, plannedMinutes: 0,
      startedAt: new Date().toISOString(), endedAt: null, totalScore: null, notes: '{}',
    }
    return db.sessions.add(s)
  }
  return (
    <Card title="Диагностика по задачам">
      <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
        30–40 задач из банка, по несколько на каждый блок. Решаешь вне приложения в своём темпе (можно за несколько дней), здесь отмечаешь результат и время.
      </p>
      {tasks.length === 0 ? (
        <p>Банк задач пуст. Добавь задачи из открытых источников на экране <Link to="/tasks" className="text-blue-700 underline dark:text-blue-400">«Задачи»</Link>.</p>
      ) : (
        <>
          <button type="button" onClick={() => setSelected(pickDiagnosticTasks(tasks, topics).map((t) => t.id))}
            className={`${btn} mb-3 bg-slate-200 dark:bg-slate-800`}>
            Подобрать автоматически (до 9 на блок)
          </button>
          <TaskPicker tasks={tasks} topics={topicMap} selected={selected} onChange={setSelected} />
          <p className="mt-2 text-sm">Выбрано: {selected.length}{selected.length > 0 && selected.length < 30 && ' (рекомендуется 30–40, но можно и меньше)'}</p>
          <button type="button" disabled={selected.length === 0} onClick={start} className={`${btn} mt-3 bg-blue-700 text-white disabled:opacity-40`}>
            Начать диагностику
          </button>
        </>
      )}
    </Card>
  )
}

function InProgress({ session, tasks, topics }: { session: Session; tasks: Task[]; topics: Topic[] }) {
  const sessionTasks = session.taskIds.map((id) => tasks.find((t) => t.id === id)).filter(Boolean) as Task[]
  const [res, setResRaw] = useState<Record<string, TaskResult>>(() => {
    try { return JSON.parse(session.notes || '{}') } catch { return {} }
  })
  // черновик сохраняется в сессии, чтобы не потерять при перезагрузке
  const setRes = (v: Record<string, TaskResult>) => { setResRaw(v); db.sessions.update(session.id, { notes: JSON.stringify(v) }) }

  const answered = sessionTasks.filter((t) => res[t.id]?.result)
  const preview = useMemo(() => {
    const attempts: Attempt[] = answered.map((t) => ({
      id: t.id, taskId: t.id, date: todayISO(), result: res[t.id].result!, minutes: res[t.id].minutes, errorType: null, note: '',
    }))
    return diagnosticLevels(attempts, tasks)
  }, [answered, res, tasks])

  const finish = async () => {
    for (const t of answered) {
      await recordAttempt({ taskId: t.id, result: res[t.id].result!, minutes: res[t.id].minutes, note: 'диагностика', applyLevel: false })
    }
    await db.transaction('rw', db.topics, db.sessions, async () => {
      for (const [id, level] of preview) await db.topics.update(id, { level })
      await db.sessions.update(session.id, { endedAt: new Date().toISOString(), resultsSaved: true })
    })
  }
  const topicName = (id: string) => topics.find((t) => t.id === id)?.name ?? id

  return (
    <>
      <Card title={`Диагностика: отмечено ${answered.length} из ${sessionTasks.length}`}>
        <ResultsForm tasks={sessionTasks} value={res} onChange={setRes} />
      </Card>
      {preview.size > 0 && (
        <Card title="Стартовые уровни по результатам">
          <ul className="space-y-1 text-sm">
            {[...preview].map(([id, lvl]) => (
              <li key={id} className="flex justify-between"><span>{topicName(id)}</span><span>→ {lvl}</span></li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Темы, которых не было в диагностике, сохранят текущий уровень.</p>
        </Card>
      )}
      <button type="button" disabled={answered.length === 0} onClick={finish} className={`${btn} mb-2 bg-blue-700 text-white disabled:opacity-40`}>
        Завершить и выставить уровни
      </button>
      <button type="button" onClick={() => db.sessions.delete(session.id)} className={`${btn} bg-slate-200 dark:bg-slate-800`}>
        Отменить диагностику
      </button>
    </>
  )
}

export default function DiagnosticScreen() {
  const topics = useLiveQuery(() => db.topics.toArray())
  const tasks = useLiveQuery(() => db.tasks.toArray())
  const sessions = useLiveQuery(() => db.sessions.where('type').equals('diagnostic').toArray())
  if (!topics || !tasks || !sessions) return null
  const active = sessions.find((s) => !s.resultsSaved)
  const finished = sessions.filter((s) => s.resultsSaved)

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Входная диагностика</h1>
      {active ? (
        <InProgress session={active} tasks={tasks} topics={topics} />
      ) : (
        <>
          {finished.length > 0 && (
            <Card title="Первый план: с чего начать">
              <p className="mb-2 text-sm text-slate-600 dark:text-slate-400">
                Самые важные темы с низким уровнем. Полный план на неделю появится вместе с планировщиком.
              </p>
              <ol className="list-decimal pl-6">
                {weakTopics(topics, 5).map((t) => <li key={t.id}>{t.name} <span className="text-sm text-slate-500">· ур. {t.level}</span></li>)}
              </ol>
            </Card>
          )}
          <SelfAssessment topics={topics} />
          <Setup tasks={tasks} topics={topics} />
        </>
      )}
    </>
  )
}
