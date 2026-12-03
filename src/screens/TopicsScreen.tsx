import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { db } from '../db/db'
import type { BlockId, Topic, TopicLevel } from '../db/types'
import Card from '../components/Card'
import { BLOCKS } from '../data/topics'
import { LEVEL_NAMES, coverage, weakTopics } from '../lib/topics'

export const LEVEL_STYLE = [
  'bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-100',
  'bg-red-100 text-red-900 dark:bg-red-900/60 dark:text-red-100',
  'bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-100',
  'bg-lime-100 text-lime-900 dark:bg-lime-900/60 dark:text-lime-100',
  'bg-emerald-200 text-emerald-900 dark:bg-emerald-800 dark:text-emerald-50',
]

const pct = (x: number) => `${Math.round(x * 100)}%`

function Bar({ value }: { value: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" aria-hidden="true">
      <div className="h-full rounded-full bg-blue-600" style={{ width: pct(value) }} />
    </div>
  )
}

function TopicEditor({ topic, taskCount }: { topic: Topic; taskCount: number }) {
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const addResource = () => {
    if (!/^https?:\/\//i.test(url)) return
    db.topics.update(topic.id, { resources: [...topic.resources, { title: title || url, url }] })
    setTitle('')
    setUrl('')
  }
  return (
    <div className="mt-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
      <p className="mb-1 text-sm font-medium">Уровень знания</p>
      <div className="mb-3 grid grid-cols-5 gap-1" role="group" aria-label="Уровень знания">
        {LEVEL_NAMES.map((name, lvl) => (
          <button
            key={lvl}
            type="button"
            aria-pressed={topic.level === lvl}
            title={name}
            onClick={() => db.topics.update(topic.id, { level: lvl as TopicLevel })}
            className={`rounded-lg py-2 text-sm font-semibold ${LEVEL_STYLE[lvl]} ${topic.level === lvl ? 'ring-2 ring-blue-600' : ''}`}
          >
            {lvl}
          </button>
        ))}
      </div>
      <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
        Сейчас: {topic.level} — {LEVEL_NAMES[topic.level]}. Уровень также меняется сам, когда отмечаешь результаты задач.
      </p>
      <p className="mb-1 text-sm font-medium">Приоритет</p>
      <div className="mb-3 grid grid-cols-5 gap-1" role="group" aria-label="Приоритет">
        {[1, 2, 3, 4, 5].map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={topic.priority === p}
            onClick={() => db.topics.update(topic.id, { priority: p as Topic['priority'] })}
            className={`rounded-lg py-2 text-sm ${topic.priority === p ? 'bg-blue-700 font-semibold text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
          >
            {p}
          </button>
        ))}
      </div>
      <p className="mb-1 text-sm font-medium">Материалы</p>
      <ul className="mb-2 space-y-1">
        {topic.resources.map((r, i) => (
          <li key={i} className="flex items-center justify-between gap-2">
            <a href={r.url} target="_blank" rel="noreferrer" className="truncate text-blue-700 underline dark:text-blue-400">{r.title}</a>
            <button
              type="button"
              aria-label={`Удалить ${r.title}`}
              className="px-2 text-red-700 dark:text-red-400"
              onClick={() => db.topics.update(topic.id, { resources: topic.resources.filter((_, j) => j !== i) })}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input aria-label="Название материала" placeholder="Название" value={title} onChange={(e) => setTitle(e.target.value)} className="flex-1 rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
        <input aria-label="Ссылка" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} className="flex-1 rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
        <button type="button" onClick={addResource} className="rounded-lg bg-slate-800 px-3 py-2 text-white dark:bg-slate-200 dark:text-slate-900">Добавить</button>
      </div>
      <p className="mt-3 text-sm">
        <Link to={`/tasks?topic=${topic.id}`} className="text-blue-700 underline dark:text-blue-400">
          Задачи по теме в банке: {taskCount}
        </Link>
      </p>
    </div>
  )
}

export default function TopicsScreen() {
  const topics = useLiveQuery(() => db.topics.toArray())
  const tasks = useLiveQuery(() => db.tasks.toArray())
  const [open, setOpen] = useState<string | null>(null)
  if (!topics || !tasks) return null

  const countByTopic = new Map<string, number>()
  for (const t of tasks) for (const id of t.topicIds) countByTopic.set(id, (countByTopic.get(id) ?? 0) + 1)
  const weak = weakTopics(topics, 5)
  const cov = coverage(topics)

  const renderTopic = (t: Topic, nested = false) => (
    <li key={t.id} className={nested ? 'ml-4' : ''}>
      <button
        type="button"
        aria-expanded={open === t.id}
        onClick={() => setOpen(open === t.id ? null : t.id)}
        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left ${LEVEL_STYLE[t.level]}`}
      >
        <span>{t.name}</span>
        <span className="ml-2 shrink-0 text-sm">ур. {t.level} · п{t.priority}</span>
      </button>
      {open === t.id && <TopicEditor topic={t} taskCount={countByTopic.get(t.id) ?? 0} />}
    </li>
  )

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Карта тем</h1>

      <Card title={`Покрытие: ${pct(cov)}`}>
        <Bar value={cov} />
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Доля тем с уровнем 2 и выше. Цель к 15 января 2027: не меньше 70%.
        </p>
        <div className="mt-3 flex flex-wrap gap-1 text-xs" aria-label="Легенда уровней">
          {LEVEL_NAMES.map((n, i) => (
            <span key={i} className={`rounded px-2 py-1 ${LEVEL_STYLE[i]}`}>{i}: {n}</span>
          ))}
        </div>
      </Card>

      <Card title="Слабые темы">
        <p className="mb-2 text-sm text-slate-600 dark:text-slate-400">Важные темы с низким уровнем. С них стоит начинать.</p>
        <ol className="list-decimal space-y-1 pl-6">
          {weak.map((t) => (
            <li key={t.id}>
              <button type="button" className="text-left underline" onClick={() => setOpen(t.id)}>{t.name}</button>
              <span className="text-sm text-slate-500"> · {BLOCKS[t.blockId]}, ур. {t.level}</span>
            </li>
          ))}
        </ol>
      </Card>

      {(Object.keys(BLOCKS) as BlockId[]).map((b) => {
        const inBlock = topics.filter((t) => t.blockId === b)
        const roots = inBlock.filter((t) => !t.parentId).sort((x, y) => y.priority - x.priority || x.name.localeCompare(y.name))
        return (
          <Card key={b} title={`${b}. ${BLOCKS[b]} · ${pct(coverage(inBlock))}`}>
            <ul className="space-y-1">
              {roots.flatMap((r) => [
                renderTopic(r),
                ...inBlock.filter((c) => c.parentId === r.id).map((c) => renderTopic(c, true)),
              ])}
            </ul>
          </Card>
        )
      })}

      <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
        Список тем — гипотеза по описанию профиля, а не официальная программа. Сверяй с заданиями прошлых лет и меняй приоритеты.
      </p>
    </>
  )
}
