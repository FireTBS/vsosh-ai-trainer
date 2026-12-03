import type { AttemptResult, Task } from '../db/types'
import { taskTitle } from './TaskPicker'

export interface TaskResult {
  result: AttemptResult | null
  minutes: number
}

const OPTIONS: [AttemptResult, string][] = [['solved', 'Решил'], ['hint', 'С подсказкой'], ['failed', 'Не решил']]

/** Форма результатов по каждой задаче (туры и диагностика). */
export default function ResultsForm(props: {
  tasks: Task[]
  value: Record<string, TaskResult>
  onChange: (v: Record<string, TaskResult>) => void
}) {
  return (
    <ol className="space-y-3">
      {props.tasks.map((t, i) => {
        const r = props.value[t.id] ?? { result: null, minutes: 0 }
        const set = (patch: Partial<TaskResult>) => props.onChange({ ...props.value, [t.id]: { ...r, ...patch } })
        return (
          <li key={t.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <p className="mb-2">
              {i + 1}.{' '}
              <a href={t.url} target="_blank" rel="noreferrer" className="text-blue-700 underline dark:text-blue-400">{taskTitle(t)}</a>
              <span className="text-sm text-slate-600 dark:text-slate-400"> · сложн. {t.difficulty}</span>
            </p>
            <div className="grid grid-cols-3 gap-1" role="group" aria-label={`Результат задачи ${i + 1}`}>
              {OPTIONS.map(([res, label]) => (
                <button key={res} type="button" aria-pressed={r.result === res} onClick={() => set({ result: res })}
                  className={`rounded-lg py-2 text-sm ${r.result === res ? 'bg-blue-700 font-semibold text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
                  {label}
                </button>
              ))}
            </div>
            <label className="mt-2 flex items-center gap-2 text-sm">
              Минут:
              <input type="number" min={0} max={600} value={r.minutes} onChange={(e) => set({ minutes: Number(e.target.value) || 0 })}
                className="w-24 rounded-lg border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-800" />
            </label>
          </li>
        )
      })}
    </ol>
  )
}
