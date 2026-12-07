// Карточки с интервальным повторением: переворачиваешь, честно отмечаешь «знал / не знал».
// Ящики Лайтнера: 1, 2, 4, 8, 16 дней. Прогресс хранится на телефоне.
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { DECKS, type Flashcard } from '../../data/academy/flashcards'
import { addDays } from '../../lib/leitner'
import { todayISO } from '../../lib/dates'
import Md from '../../components/Md'
import Neiry from '../../components/Neiry'

const KEY = 'flashcards'
const INTERVALS = [1, 2, 4, 8, 16]
const NEW_PER_SESSION = 15
type Progress = Record<string, { box: number; due: string }>

function load(): Progress {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} }
}
function save(p: Progress) {
  try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* нет хранилища */ }
}

export default function CardsScreen() {
  const id = useParams().deck
  return id ? <DeckSession key={id} id={id} /> : <DeckList />
}

function DeckList() {
  const p = load()
  const today = todayISO()
  return (
    <>
      <Link to="/academy" className="text-sm text-blue-700 underline dark:text-blue-400">← Академия</Link>
      <h1 className="mb-1 mt-1 text-[1.45rem]">🃏 Карточки</h1>
      <p className="mb-4 text-slate-600 dark:text-slate-400">Формулы, API и ударения. Переверни карточку, честно отметь, знал ли ответ. Известные карточки возвращаются через 1, 2, 4, 8, 16 дней, забытые — завтра.</p>
      <ul className="space-y-2">
        {DECKS.map((d) => {
          const seen = d.cards.filter((c) => p[c.id]).length
          const due = d.cards.filter((c) => p[c.id] && p[c.id].due <= today).length
          const learned = d.cards.filter((c) => (p[c.id]?.box ?? 0) >= 4).length
          return (
            <li key={d.id}>
              <Link to={`/academy/cards/${d.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                <span className="text-3xl">{d.icon}</span>
                <span className="min-w-0 flex-1">
                  <b className="block">{d.title}</b>
                  <span className="text-sm text-slate-600 dark:text-slate-400">{d.about}</span>
                  <span className="block text-xs text-slate-500">{d.cards.length} карточек · начато {seen} · выучено {learned}</span>
                </span>
                {due > 0 && <span className="rounded-full bg-amber-100 px-2 py-1 text-sm font-bold text-amber-900">{due}</span>}
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function DeckSession({ id }: { id: string }) {
  const d = DECKS.find((x) => x.id === id)
  const today = todayISO()
  const queue = useMemo<Flashcard[]>(() => {
    if (!d) return []
    const p = load()
    const due = d.cards.filter((c) => p[c.id] && p[c.id].due <= today).sort((a, b) => p[a.id].box - p[b.id].box)
    const fresh = d.cards.filter((c) => !p[c.id]).slice(0, NEW_PER_SESSION)
    return [...due, ...fresh]
  }, [d, today])
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)
  const [right, setRight] = useState(0)
  if (!d) return <p>Нет такой колоды.</p>
  const back = <Link to="/academy/cards" className="text-sm text-blue-700 underline dark:text-blue-400">← Колоды</Link>
  if (!queue.length) return <>{back}<p className="py-10 text-center">На сегодня в колоде «{d.title}» всё повторено 🎉</p></>
  if (i >= queue.length) {
    return (
      <div className="py-8 text-center">
        <Neiry mood={right === queue.length ? 'fire' : 'happy'} size={88} className="mx-auto" />
        <h1 className="mt-2 text-[1.45rem]">Знал {right} из {queue.length}</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">Забытые карточки вернутся завтра.</p>
        <Link to="/academy/cards" className="mt-6 inline-block rounded-2xl bg-blue-700 px-6 py-3 font-bold text-white">К колодам</Link>
      </div>
    )
  }
  const c = queue[i]
  const mark = (ok: boolean) => {
    const p = load()
    const box = ok ? Math.min((p[c.id]?.box ?? 0) + 1, INTERVALS.length) : 1
    p[c.id] = { box, due: addDays(today, ok ? INTERVALS[box - 1] : 1) }
    save(p)
    if (ok) setRight((r) => r + 1)
    setFlip(false)
    setI(i + 1)
  }
  return (
    <>
      {back}
      <p className="mb-3 mt-1 text-sm text-slate-500">{d.icon} {d.title} · {i + 1} из {queue.length}</p>
      <button type="button" onClick={() => setFlip(!flip)}
        className="flex min-h-64 w-full flex-col items-center justify-center rounded-3xl bg-white p-6 text-center ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <Md text={c.front} className="text-xl font-semibold" />
        {flip
          ? <div className="mt-5 w-full border-t border-slate-200 pt-5 text-lg dark:border-slate-700"><Md text={c.back} /></div>
          : <p className="mt-6 text-sm text-slate-500">Вспомни ответ и нажми, чтобы перевернуть</p>}
      </button>
      {flip && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => mark(false)} className="rounded-2xl bg-red-600 py-3 font-bold text-white">✗ Не знал</button>
          <button type="button" onClick={() => mark(true)} className="rounded-2xl bg-green-600 py-3 font-bold text-white">✓ Знал</button>
        </div>
      )}
    </>
  )
}
