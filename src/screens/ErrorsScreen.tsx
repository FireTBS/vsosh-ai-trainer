import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { db } from '../db/db'
import { addErrorCard, reviewCard } from '../db/actions'
import type { Attempt, ErrorCard, ErrorType, Task, Topic } from '../db/types'
import Card from '../components/Card'
import { taskTitle } from '../components/TaskPicker'
import { ERROR_TYPES, addDays, dueCards, intervalFor } from '../lib/leitner'
import { todayISO } from '../lib/dates'

const btn = 'rounded-xl px-4 py-2 font-semibold disabled:opacity-40'
const input = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800'

function ErrorForm({ attempt, task, topics, onDone }: { attempt: Attempt; task?: Task; topics: Map<string, Topic>; onDone?: () => void }) {
  const [type, setType] = useState<ErrorType | null>(null)
  const [topicId, setTopicId] = useState(task?.topicIds[0] ?? '')
  const [lesson, setLesson] = useState('')
  const topicOptions = task && task.topicIds.length > 0 ? task.topicIds : [...topics.keys()]
  return (
    <li className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
      <p className="mb-2">
        {task ? <a href={task.url} target="_blank" rel="noreferrer" className="text-blue-700 underline dark:text-blue-400">{taskTitle(task)}</a> : 'Задача удалена'}
        <span className="text-sm text-slate-600 dark:text-slate-400"> · {attempt.date} · {attempt.result === 'failed' ? 'не решил' : 'с подсказкой'}</span>
      </p>
      <p className="mb-1 text-sm font-medium">Почему?</p>
      <div className="mb-2 flex flex-wrap gap-1" role="group" aria-label="Тип ошибки">
        {(Object.keys(ERROR_TYPES) as ErrorType[]).map((t) => (
          <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)}
            className={`rounded-lg px-3 py-2 text-sm ${type === t ? 'bg-blue-700 font-semibold text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
            {ERROR_TYPES[t]}
          </button>
        ))}
      </div>
      <label className="mb-1 block text-sm font-medium" htmlFor={`topic-${attempt.id}`}>Тема</label>
      <select id={`topic-${attempt.id}`} className={`${input} mb-2`} value={topicId} onChange={(e) => setTopicId(e.target.value)}>
        <option value="">без темы</option>
        {topicOptions.map((id) => <option key={id} value={id}>{topics.get(id)?.name ?? id}</option>)}
      </select>
      <label className="mb-1 block text-sm font-medium" htmlFor={`lesson-${attempt.id}`}>Что я теперь знаю</label>
      <textarea id={`lesson-${attempt.id}`} rows={2} className={input} value={lesson} onChange={(e) => setLesson(e.target.value)}
        placeholder="Например: precision считается по предсказанным положительным, а не по реальным" />
      <button type="button" disabled={!type || lesson.trim() === ''} className={`${btn} mt-2 w-full bg-blue-700 text-white`}
        onClick={async () => { await addErrorCard({ attemptId: attempt.id, topicId: topicId || null, errorType: type!, lesson: lesson.trim() }); onDone?.() }}>
        Записать в дневник
      </button>
    </li>
  )
}

function ReviewItem({ card, task, topic }: { card: ErrorCard; task?: Task; topic?: Topic }) {
  const [shown, setShown] = useState(false)
  const today = todayISO()
  const late = card.nextReviewDate < today
  return (
    <li className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
      <p>
        {task ? <a href={task.url} target="_blank" rel="noreferrer" className="text-blue-700 underline dark:text-blue-400">{taskTitle(task)}</a> : 'Задача удалена'}
      </p>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        {ERROR_TYPES[card.errorType]}{topic && ` · ${topic.name}`} · ящик {card.box}
        {late && ' · отложено, ничего страшного'}
      </p>
      <p className="mt-2 text-sm">Вспомни, в чём была ошибка и как правильно. Если нужно, перереши задачу.</p>
      {!shown ? (
        <button type="button" className={`${btn} mt-2 w-full bg-slate-200 dark:bg-slate-800`} onClick={() => setShown(true)}>
          Показать, что я теперь знаю
        </button>
      ) : (
        <>
          <p className="mt-2 rounded-lg bg-amber-50 p-2 dark:bg-amber-900/40">{card.lesson}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" className={`${btn} bg-emerald-700 text-white`} onClick={() => reviewCard(card.id, true)}>
              Помню ✓
            </button>
            <button type="button" className={`${btn} bg-slate-600 text-white`} onClick={() => reviewCard(card.id, false)}>
              Не помню
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            «Помню» → следующее повторение через {intervalFor(Math.min(5, card.box + 1) as ErrorCard['box'])} дн., «Не помню» → завтра.
          </p>
        </>
      )}
    </li>
  )
}

export default function ErrorsScreen() {
  const [params, setParams] = useSearchParams()
  const cards = useLiveQuery(() => db.errorCards.toArray())
  const attempts = useLiveQuery(() => db.attempts.toArray())
  const tasks = useLiveQuery(() => db.tasks.toArray())
  const topicList = useLiveQuery(() => db.topics.toArray())
  const [typeFilter, setTypeFilter] = useState<ErrorType | ''>('')
  if (!cards || !attempts || !tasks || !topicList) return null

  const today = todayISO()
  const topics = new Map(topicList.map((t) => [t.id, t]))
  const taskById = new Map(tasks.map((t) => [t.id, t]))
  const attemptById = new Map(attempts.map((a) => [a.id, a]))
  const taskOf = (c: ErrorCard) => taskById.get(attemptById.get(c.attemptId)?.taskId ?? '')
  const due = dueCards(cards, today)

  // неразобранные попытки: из ссылки после тура или неудачные/с подсказкой за последние 14 дней
  const withCard = new Set(cards.map((c) => c.attemptId))
  const requested = new Set((params.get('attempts') ?? '').split(',').filter(Boolean))
  const since = addDays(today, -14)
  const pending = attempts
    .filter((a) => !withCard.has(a.id) && a.result !== 'solved' && (requested.has(a.id) || a.date >= since))
    .sort((a, b) => (requested.has(b.id) ? 1 : 0) - (requested.has(a.id) ? 1 : 0) || b.date.localeCompare(a.date))

  const counts = new Map<ErrorType, number>()
  for (const c of cards) counts.set(c.errorType, (counts.get(c.errorType) ?? 0) + 1)
  const all = cards.filter((c) => !typeFilter || c.errorType === typeFilter).sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate))

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Ошибки и повторения</h1>

      <Card title={due.length > 0 ? `Повторить сегодня: ${due.length}` : 'Повторения на сегодня'}>
        {due.length === 0
          ? <p className="text-slate-600 dark:text-slate-400">На сегодня повторений нет.</p>
          : <ul className="space-y-2">{due.map((c) => <ReviewItem key={c.id} card={c} task={taskOf(c)} topic={c.topicId ? topics.get(c.topicId) : undefined} />)}</ul>}
      </Card>

      {pending.length > 0 && (
        <Card title={`Разобрать ошибки: ${pending.length}`}>
          <p className="mb-2 text-sm text-slate-600 dark:text-slate-400">Нерешённые задачи и задачи с подсказкой. Запиши, что пошло не так, и они попадут в повторения.</p>
          <ul className="space-y-2">
            {pending.slice(0, 20).map((a) => (
              <ErrorForm key={a.id} attempt={a} task={taskById.get(a.taskId)} topics={topics}
                onDone={() => { if (requested.has(a.id)) { requested.delete(a.id); setParams(requested.size ? { attempts: [...requested].join(',') } : {}) } }} />
            ))}
          </ul>
        </Card>
      )}

      <Card title={`Дневник ошибок: ${cards.length}`}>
        {cards.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Фильтр по типу">
            <button type="button" aria-pressed={typeFilter === ''} onClick={() => setTypeFilter('')}
              className={`rounded-lg px-3 py-1 text-sm ${typeFilter === '' ? 'bg-blue-700 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>Все</button>
            {(Object.keys(ERROR_TYPES) as ErrorType[]).map((t) => (
              <button key={t} type="button" aria-pressed={typeFilter === t} onClick={() => setTypeFilter(t)}
                className={`rounded-lg px-3 py-1 text-sm ${typeFilter === t ? 'bg-blue-700 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
                {ERROR_TYPES[t]} · {counts.get(t) ?? 0}
              </button>
            ))}
          </div>
        )}
        {cards.length === 0 && <p className="text-slate-600 dark:text-slate-400">Пока пусто. Ошибки появятся после туров и задач, отмеченных как «не решил» или «с подсказкой».</p>}
        <ul className="space-y-2">
          {all.map((c) => (
            <li key={c.id} className="rounded-lg bg-slate-100 p-2 dark:bg-slate-800">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {ERROR_TYPES[c.errorType]}{c.topicId && ` · ${topics.get(c.topicId)?.name ?? ''}`} · ящик {c.box} · повторить {c.nextReviewDate}
              </p>
              <p>{c.lesson}</p>
              <button type="button" className="mt-1 text-sm text-red-700 underline dark:text-red-400" onClick={() => db.errorCards.delete(c.id)}>Удалить</button>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}
