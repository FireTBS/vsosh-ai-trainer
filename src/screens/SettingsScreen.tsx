import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { db } from '../db/db'
import type { Settings, Weekday } from '../db/types'
import Card from '../components/Card'
import { exportAll, importAll } from '../lib/backup'
import { applyTheme, enableBackgroundReminders } from '../lib/pwa'
import { checkReminders } from '../lib/notify'
import { isNative, requestNativeNotifications, rescheduleNative, saveFile, testNativeNotification } from '../lib/native'
import { todayISO } from '../lib/dates'
import { goalsOf } from '../lib/timeLog'
import { AI_MODEL, getAiKey, setAiKey } from '../lib/ai'

const WEEKDAYS = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье']
const btn = 'w-full rounded-xl px-4 py-3 font-semibold disabled:opacity-40'
const select = 'rounded-lg border border-slate-300 px-2 py-2 dark:border-slate-700 dark:bg-slate-800'

interface BeforeInstallPromptEvent extends Event { prompt(): Promise<void> }

function save(patch: Partial<Settings>) {
  return db.settings.update('settings', patch)
}

const HOURS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6]

/** Цели на день: сколько часов на олимпиады и на ЕГЭ (по ним таймер, серия и напоминания 14:00/20:00). */
function DailyGoals({ s }: { s: Settings }) {
  const g = goalsOf(s)
  const set = async (track: 'olymp' | 'ege', hours: number) => {
    await save({ dailyGoals: { ...g, [track]: Math.round(hours * 60) }, dailyGoalsRev: 2 })
    await rescheduleNative()
  }
  return (
    <Card title="Цель на день">
      <div className="grid grid-cols-2 gap-3">
        {([['olymp', 'Олимпиады'], ['ege', 'ЕГЭ']] as const).map(([k, label]) => (
          <label key={k} className="text-sm">{label}, часов
            <select className={`${select} mt-1 w-full`} value={g[k] / 60} onChange={(e) => set(k, Number(e.target.value))}>
              {[...new Set([...HOURS, g[k] / 60])].sort((a, b) => a - b).map((h) => <option key={h} value={h}>{String(h).replace('.', ',')} ч</option>)}
            </select>
          </label>
        ))}
      </div>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">По этим целям считаются полоски «Время сегодня», серия дней и напоминания в 14:00 и 20:00.</p>
    </Card>
  )
}

function Notifications({ s }: { s: Settings }) {
  const [msg, setMsg] = useState('')
  const native = isNative()
  const supported = native || (typeof Notification !== 'undefined' && 'serviceWorker' in navigator)
  const toggle = async (on: boolean) => {
    if (!on) { await save({ notifications: false }); await rescheduleNative(); setMsg(''); return }
    if (native) {
      if (!(await requestNativeNotifications())) { setMsg('Android не разрешил уведомления. Разреши их в настройках приложения.'); return }
      await save({ notifications: true })
      const n = await rescheduleNative()
      setMsg(`Включено. Запланировано напоминаний на 2 недели: ${n}. Они придут по расписанию, даже если приложение закрыто.`)
      return
    }
    const perm = await Notification.requestPermission()
    if (perm !== 'granted') { setMsg('Браузер не разрешил уведомления. Разреши их в настройках сайта.'); return }
    await save({ notifications: true })
    const bg = await enableBackgroundReminders()
    setMsg(bg
      ? 'Включено. Напоминания будут приходить и когда приложение закрыто (примерно раз в несколько часов, время выбирает браузер).'
      : 'Включено. Напоминания приходят, пока приложение открыто или свёрнуто. Фоновые напоминания при закрытом приложении работают только в Chrome на Android/компьютере после установки приложения.')
  }
  const test = async () => {
    try {
      if (native) { await testNativeNotification(); setMsg('Уведомление придёт через 5 секунд.'); return }
      const reg = await navigator.serviceWorker.ready
      await reg.showNotification('Проверка напоминаний', { body: 'Если ты это видишь, уведомления работают.', icon: 'pwa-192.png', tag: 'test' })
      await checkReminders(db, reg)
    } catch (e) {
      setMsg(`Уведомление не показалось: ${e instanceof Error ? e.message : String(e)}`)
    }
  }
  return (
    <Card title="Напоминания">
      {!supported ? <p>Этот браузер не поддерживает уведомления.</p> : (
        <>
          <label className="flex items-center gap-3">
            <input type="checkbox" className="h-6 w-6" checked={s.notifications} onChange={(e) => toggle(e.target.checked)} />
            План дня, повторения, «до этапа осталось 30/14/7/3/1 дней», резервная копия
          </label>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Тихий режим настраивается в профиле (по умолчанию 23:00–08:00).</p>
          {msg && <p className="mt-2 rounded-lg bg-slate-100 p-2 text-sm dark:bg-slate-800">{msg}</p>}
          {s.notifications && <button type="button" className={`${btn} mt-3 bg-slate-200 dark:bg-slate-800`} onClick={test}>Проверить уведомление</button>}
        </>
      )}
    </Card>
  )
}

function Backup({ s }: { s: Settings }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const doExport = async () => {
    const data = await exportAll(db)
    await saveFile(`vsosh-ai-trainer-${todayISO()}.json`, JSON.stringify(data), 'application/json')
    await save({ lastBackupAt: new Date().toISOString() })
    await rescheduleNative()
    const total = Object.values(data.data).reduce((n, rows) => n + rows.length, 0)
    setMsg(`Сохранено записей: ${total}. Храни файл в облаке или на компьютере.`)
  }
  const doImport = async (f: File) => {
    try {
      const json = JSON.parse(await f.text())
      if (!window.confirm('Импорт заменит все текущие данные данными из файла. Продолжить?')) return
      const counts = await importAll(db, json)
      setMsg(`Загружено: задач ${counts.tasks}, тем ${counts.topics}, попыток ${counts.attempts}, ошибок ${counts.errorCards}.`)
      applyTheme((await db.settings.get('settings'))?.theme ?? 'system')
    } catch (e) {
      setMsg(`Не получилось: ${e instanceof Error ? e.message : String(e)}`)
    }
  }
  return (
    <Card title="Экспорт и импорт">
      <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
        Данные хранятся только в этом браузере. Если очистить данные сайта или сменить телефон, без копии они пропадут.
        Последняя копия: {s.lastBackupAt ? s.lastBackupAt.slice(0, 10) : 'ещё не было'}.
      </p>
      <button type="button" className={`${btn} mb-2 bg-blue-700 text-white`} onClick={doExport}>Скачать копию (JSON)</button>
      <button type="button" className={`${btn} bg-slate-200 dark:bg-slate-800`} onClick={() => fileRef.current?.click()}>Загрузить копию</button>
      <input ref={fileRef} type="file" accept=".json,application/json" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) doImport(f); e.target.value = '' }} />
      <label className="mt-3 flex items-center justify-between gap-2">
        Напоминать о копии в
        <select className={select} value={s.backupReminderDay} onChange={(e) => save({ backupReminderDay: Number(e.target.value) as Weekday })}>
          {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
        </select>
      </label>
      {msg && <p className="mt-2 rounded-lg bg-slate-100 p-2 text-sm dark:bg-slate-800">{msg}</p>}
    </Card>
  )
}

function Install() {
  const [evt, setEvt] = useState<BeforeInstallPromptEvent | null>(null)
  const installed = isNative() || window.matchMedia('(display-mode: standalone)').matches
  useEffect(() => {
    const h = (e: Event) => { e.preventDefault(); setEvt(e as BeforeInstallPromptEvent) }
    window.addEventListener('beforeinstallprompt', h)
    return () => window.removeEventListener('beforeinstallprompt', h)
  }, [])
  return (
    <Card title="Установка">
      {installed ? <p>Приложение установлено и работает без интернета.</p> : (
        <>
          {evt && <button type="button" className={`${btn} mb-2 bg-blue-700 text-white`} onClick={() => evt.prompt()}>Установить приложение</button>}
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Android, Chrome: меню ⋮ → «Установить приложение». iPhone, Safari: «Поделиться» → «На экран Домой».
            После первого открытия приложение работает офлайн. Песочница Python работает офлайн после первого запуска с интернетом.
          </p>
        </>
      )}
    </Card>
  )
}

function AiKey() {
  const [k, setK] = useState(getAiKey)
  const [saved, setSaved] = useState(false)
  return (
    <Card title="🤖 ИИ-наставник">
      <p className="mb-2 text-sm text-slate-600 dark:text-slate-400">Подсказки к задачам с кодом, подробные разборы вопросов и проверка сочинений. Работает на твоём ключе Claude API (модель {AI_MODEL}). Ключ хранится только на этом телефоне и уходит только в API Anthropic. Запросы платные по тарифу API.</p>
      <input type="password" value={k} onChange={(e) => { setK(e.target.value); setSaved(false) }} placeholder="sk-ant-…" autoComplete="off" aria-label="Ключ Claude API"
        className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800" />
      <button type="button" onClick={() => { setAiKey(k); setSaved(true) }} className={`${btn} mt-2 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900`}>{saved ? '✓ Сохранено' : 'Сохранить ключ'}</button>
      <p className="mt-2 text-xs text-slate-500">Ключ создаётся в консоли Anthropic: platform.claude.com → API keys. Поставь там лимит трат, чтобы не уйти в минус.</p>
    </Card>
  )
}

export default function SettingsScreen() {
  const s = useLiveQuery(() => db.settings.get('settings'))
  if (!s) return null
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Настройки и экспорт</h1>
      <DailyGoals s={s} />
      <Notifications s={s} />
      <Backup s={s} />
      <AiKey />
      <Card title="Тема">
        <div className="grid grid-cols-3 gap-1" role="group" aria-label="Тема">
          {([['system', 'Как в системе'], ['light', 'Светлая'], ['dark', 'Тёмная']] as const).map(([v, label]) => (
            <button key={v} type="button" aria-pressed={s.theme === v} onClick={() => { save({ theme: v }); applyTheme(v) }}
              className={`rounded-lg py-2 text-sm ${s.theme === v ? 'bg-blue-700 font-semibold text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
              {label}
            </button>
          ))}
        </div>
      </Card>
      <Install />
    </>
  )
}
