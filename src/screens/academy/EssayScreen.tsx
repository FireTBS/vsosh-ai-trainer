// Сочинение ЕГЭ (задание 27): пишешь в приложении, черновик сохраняется, проверка ИИ или отправка в чат.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AiHelp from '../../components/AiHelp'
import { saveFile } from '../../lib/native'
import { todayISO } from '../../lib/dates'

const KEY = 'essay-draft'
const words = (s: string) => (s.match(/[A-Za-zА-Яа-яЁё0-9-]+/g) ?? []).filter((w) => w !== '-').length

function load(): { source: string; text: string } {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '') } catch { return { source: '', text: '' } }
}

export default function EssayScreen() {
  const [d, setD] = useState(load)
  const [msg, setMsg] = useState('')
  const [arm, setArm] = useState(false)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(d)) } catch { /* нет хранилища */ } }, [d])
  const n = words(d.text)
  const full = () => `Исходный текст (или его тема и автор):\n${d.source || '(не указан)'}\n\nСочинение (${n} слов):\n${d.text}`
  const share = async () => {
    try { await navigator.clipboard.writeText(`Проверь моё сочинение ЕГЭ по критериям.\n\n${full()}`); setMsg('Скопировано — вставь мне в чат, проверю по критериям.') } catch { /* нет буфера */ }
    await saveFile(`essay-${todayISO()}.txt`, full(), 'text/plain')
  }
  return (
    <>
      <Link to="/academy/books/rus/05-essay" className="text-sm text-blue-700 underline dark:text-blue-400">← Глава про сочинение</Link>
      <h1 className="mb-1 mt-1 text-2xl font-bold">✍️ Сочинение ЕГЭ</h1>
      <p className="mb-3 text-slate-600 dark:text-slate-400">Пиши как на экзамене: проблема, комментарий с двумя примерами и связью между ними, позиция автора, твоё отношение с обоснованием. Черновик сохраняется сам.</p>
      <label className="mb-1 block text-sm font-semibold">Исходный текст или его автор и тема</label>
      <textarea value={d.source} onChange={(e) => setD({ ...d, source: e.target.value })} rows={3} placeholder="Например: текст К. Паустовского о красоте родной природы. Можно вставить весь текст."
        className="mb-3 w-full rounded-xl border border-slate-300 p-3 dark:border-slate-700 dark:bg-slate-800" />
      <label className="mb-1 block text-sm font-semibold">Сочинение</label>
      <textarea value={d.text} onChange={(e) => setD({ ...d, text: e.target.value })} rows={16}
        className="w-full rounded-xl border border-slate-300 p-3 text-[16px] leading-relaxed dark:border-slate-700 dark:bg-slate-800" />
      <p className={`mt-1 text-sm font-semibold ${n < 150 ? 'text-red-700 dark:text-red-400' : 'text-green-700 dark:text-green-400'}`}>{n} слов {n < 150 ? '· меньше 150 слов — такое сочинение получит 0 баллов' : '· объём в норме'}</p>
      <AiHelp mode="essay" build={full} />
      <button type="button" onClick={share} disabled={!d.text.trim()} className="mt-2 w-full rounded-xl py-3 font-semibold ring-1 ring-slate-300 disabled:opacity-40 dark:ring-slate-700">📤 Отправить Claude в чат на проверку</button>
      {msg && <p className="mt-2 text-sm text-green-700 dark:text-green-400">{msg}</p>}
      <button type="button" onClick={() => { if (arm) { setD({ source: '', text: '' }); setArm(false) } else setArm(true) }} className="mt-4 w-full py-2 text-sm text-slate-500 underline">{arm ? 'Нажми ещё раз — черновик сотрётся' : 'Начать новое сочинение'}</button>
    </>
  )
}

