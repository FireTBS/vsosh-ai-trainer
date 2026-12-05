import { useState } from 'react'
import type { Task, Topic } from '../db/types'

const input = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800'

export function taskTitle(t: Task): string {
  // у задач стартового набора название лежит в начале заметки: «Род слов». …
  const name = t.notes.match(/^«([^»]+)»/)?.[1]
  return [name, t.source, t.year, t.stage, name ? '' : t.grade ? `${t.grade} кл.` : ''].filter(Boolean).join(' · ') || t.url
}

/** Выбор набора задач из банка с поиском (например, «2025 региональный» — вариант прошлого года). */
export default function TaskPicker(props: {
  tasks: Task[]
  topics: Map<string, Topic>
  selected: string[]
  onChange: (ids: string[]) => void
}) {
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()
  const shown = props.tasks.filter((t) => !query || `${taskTitle(t)} ${t.notes}`.toLowerCase().includes(query))
  const sel = new Set(props.selected)
  const toggle = (id: string) => props.onChange(sel.has(id) ? props.selected.filter((x) => x !== id) : [...props.selected, id])
  return (
    <div>
      <input type="search" aria-label="Поиск задач" placeholder="Поиск: источник, год, этап" className={input} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="my-2 flex gap-3 text-sm">
        <button type="button" className="text-blue-700 underline dark:text-blue-400"
          onClick={() => props.onChange([...new Set([...props.selected, ...shown.map((t) => t.id)])])}>
          Выбрать все найденные ({shown.length})
        </button>
        <button type="button" className="text-blue-700 underline dark:text-blue-400" onClick={() => props.onChange([])}>Снять все</button>
      </div>
      <ul className="max-h-80 space-y-1 overflow-y-auto">
        {shown.slice(0, 300).map((t) => (
          <li key={t.id}>
            <label className="flex items-start gap-2 rounded-lg px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800">
              <input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={sel.has(t.id)} onChange={() => toggle(t.id)} />
              <span>
                {taskTitle(t)}
                <span className="block text-sm text-slate-600 dark:text-slate-400">
                  сложн. {t.difficulty} · {t.topicIds.map((id) => props.topics.get(id)?.name ?? id).join(', ') || 'без темы'}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  )
}
