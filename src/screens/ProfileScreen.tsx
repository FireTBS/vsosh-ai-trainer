import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db, newId } from '../db/db'
import type { BusySlot, Profile, StageKey, Weekday } from '../db/types'
import Card from '../components/Card'
import { STAGE_NAMES } from '../lib/dates'
import { externalLoadHours, effectiveOlympiadHours, slotHours } from '../lib/load'

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const input =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800'
const label = 'mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300'

function save(patch: Partial<Profile>) {
  return db.profile.update('me', patch)
}

function StageFields({ profile, stage }: { profile: Profile; stage: StageKey }) {
  const d = profile.stageDates[stage]
  const set = (patch: Partial<typeof d>) =>
    save({ stageDates: { ...profile.stageDates, [stage]: { ...d, ...patch } } })
  return (
    <fieldset className="mb-4 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
      <legend className="px-1 font-semibold">{STAGE_NAMES[stage]}</legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor={`${stage}-start`}>Начало</label>
          <input
            id={`${stage}-start`}
            type="date"
            className={input}
            value={d.start ?? ''}
            onChange={(e) => set({ start: e.target.value || null })}
          />
        </div>
        <div>
          <label className={label} htmlFor={`${stage}-end`}>Конец (если несколько дней)</label>
          <input
            id={`${stage}-end`}
            type="date"
            className={input}
            value={d.end ?? ''}
            onChange={(e) => set({ end: e.target.value || null })}
          />
        </div>
      </div>
      <label className={`${label} mt-2`} htmlFor={`${stage}-note`}>Заметка (что известно, если даты нет)</label>
      <input
        id={`${stage}-note`}
        className={input}
        value={d.note}
        onChange={(e) => set({ note: e.target.value })}
      />
    </fieldset>
  )
}

function NumberField(props: {
  id: string
  text: string
  value: number
  min: number
  max: number
  onChange: (v: number) => void
}) {
  return (
    <div className="mb-3">
      <label className={label} htmlFor={props.id}>{props.text}</label>
      <input
        id={props.id}
        type="number"
        inputMode="decimal"
        min={props.min}
        max={props.max}
        step={0.5}
        className={input}
        value={props.value}
        onChange={(e) => {
          const v = Number(e.target.value)
          if (!Number.isNaN(v)) props.onChange(Math.min(props.max, Math.max(props.min, v)))
        }}
      />
    </div>
  )
}

function Days({ profile }: { profile: Profile }) {
  const toggle = (day: Weekday) => {
    const isRest = profile.restDays.includes(day)
    const restDays = isRest ? profile.restDays.filter((d) => d !== day) : [...profile.restDays, day]
    const studyDays = ([0, 1, 2, 3, 4, 5, 6] as Weekday[]).filter((d) => !restDays.includes(d))
    save({ restDays: restDays.sort(), studyDays })
  }
  const restCount = profile.restDays.length
  return (
    <>
      <p className="mb-2 text-sm text-slate-600 dark:text-slate-400">
        Нажми на день, чтобы сделать его днём отдыха. Рекомендуется 1–2 дня отдыха в неделю.
      </p>
      <div className="grid grid-cols-7 gap-1" role="group" aria-label="Дни отдыха">
        {WEEKDAYS.map((name, i) => {
          const rest = profile.restDays.includes(i as Weekday)
          return (
            <button
              key={name}
              type="button"
              aria-pressed={rest}
              onClick={() => toggle(i as Weekday)}
              className={`rounded-lg py-2 text-sm font-medium ${
                rest
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {name}
              <span className="block text-[11px] leading-tight">{rest ? 'отдых' : '\u00a0'}</span>
            </button>
          )
        })}
      </div>
      {restCount === 0 && (
        <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">
          Нет ни одного дня отдыха. Планировщик всё равно оставит минимум один.
        </p>
      )}
    </>
  )
}

function BusySlots({ profile }: { profile: Profile }) {
  const [draft, setDraft] = useState<Omit<BusySlot, 'id'>>({
    weekday: 0,
    from: '16:00',
    to: '18:00',
    label: 'Репетитор',
    countsAsLoad: true,
  })
  const add = () => {
    if (slotHours({ ...draft, id: '' }) <= 0) return
    save({ busySlots: [...profile.busySlots, { ...draft, id: newId() }] })
  }
  const remove = (id: string) => save({ busySlots: profile.busySlots.filter((s) => s.id !== id) })
  const sorted = [...profile.busySlots].sort((a, b) => a.weekday - b.weekday || a.from.localeCompare(b.from))

  return (
    <>
      {sorted.length === 0 && (
        <p className="mb-2 text-sm text-slate-600 dark:text-slate-400">Пока ничего не добавлено.</p>
      )}
      <ul className="mb-3 space-y-1">
        {sorted.map((s) => (
          <li key={s.id} className="flex items-center justify-between rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-800">
            <span>
              {WEEKDAYS[s.weekday]} {s.from}–{s.to} · {s.label}
              {s.countsAsLoad && <span className="text-sm text-slate-500"> · в нагрузку</span>}
            </span>
            <button type="button" onClick={() => remove(s.id)} className="px-2 text-red-700 dark:text-red-400" aria-label={`Удалить ${s.label}`}>
              ✕
            </button>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div className="col-span-2 sm:col-span-1">
          <label className={label} htmlFor="slot-day">День</label>
          <select
            id="slot-day"
            className={input}
            value={draft.weekday}
            onChange={(e) => setDraft({ ...draft, weekday: Number(e.target.value) as Weekday })}
          >
            {WEEKDAYS.map((n, i) => <option key={n} value={i}>{n}</option>)}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="slot-from">С</label>
          <input id="slot-from" type="time" className={input} value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
        </div>
        <div>
          <label className={label} htmlFor="slot-to">До</label>
          <input id="slot-to" type="time" className={input} value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
        </div>
      </div>
      <label className={`${label} mt-2`} htmlFor="slot-label">Что это</label>
      <input id="slot-label" className={input} value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
      <label className="mt-2 flex items-center gap-2">
        <input
          type="checkbox"
          checked={draft.countsAsLoad}
          onChange={(e) => setDraft({ ...draft, countsAsLoad: e.target.checked })}
          className="h-5 w-5"
        />
        Считать в общую нагрузку (ЕГЭ, репетиторы)
      </label>
      <button type="button" onClick={add} className="mt-3 w-full rounded-xl bg-slate-800 px-4 py-2 font-semibold text-white dark:bg-slate-200 dark:text-slate-900">
        Добавить занятое время
      </button>
    </>
  )
}

export default function ProfileScreen() {
  const profile = useLiveQuery(() => db.profile.get('me'))
  if (!profile) return null
  const ext = externalLoadHours(profile)
  const eff = effectiveOlympiadHours(profile)

  return (
    <>
      <h1 className="mb-1 text-2xl font-bold">Профиль и календарь</h1>
      <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">Всё сохраняется сразу и только на этом устройстве.</p>

      <Card title="Даты этапов">
        <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
          Если организаторы перенесут этап, просто поменяй дату здесь. Если даты нет, оставь поле пустым и напиши, что известно.
        </p>
        <StageFields profile={profile} stage="municipal" />
        <StageFields profile={profile} stage="regional" />
        <StageFields profile={profile} stage="final" />
      </Card>

      <Card title="Время">
        <NumberField id="weekly" text="Часов в неделю на олимпиаду" value={profile.weeklyHours} min={0} max={60} onChange={(v) => save({ weeklyHours: v })} />
        <NumberField id="limit" text="Лимит общей нагрузки в неделю (олимпиада + ЕГЭ + репетиторы), часов" value={profile.loadLimitHours} min={0} max={100} onChange={(v) => save({ loadLimitHours: v })} />
        <p className="rounded-lg bg-slate-100 p-3 text-sm dark:bg-slate-800">
          ЕГЭ и репетиторы: {ext} ч. На олимпиаду остаётся: <b>{eff} ч в неделю</b>
          {eff < profile.weeklyHours && ' (сокращено, чтобы не превысить лимит)'}.
        </p>
      </Card>

      <Card title="Дни отдыха">
        <Days profile={profile} />
      </Card>

      <Card title="Занятое время">
        <BusySlots profile={profile} />
      </Card>

      <Card title="Тихий режим уведомлений">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={label} htmlFor="quiet-start">С</label>
            <input id="quiet-start" type="time" className={input} value={profile.quietHoursStart} onChange={(e) => save({ quietHoursStart: e.target.value })} />
          </div>
          <div>
            <label className={label} htmlFor="quiet-end">До</label>
            <input id="quiet-end" type="time" className={input} value={profile.quietHoursEnd} onChange={(e) => save({ quietHoursEnd: e.target.value })} />
          </div>
        </div>
      </Card>
    </>
  )
}
