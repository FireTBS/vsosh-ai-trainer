// Учебники: список книг, оглавление книги, чтение главы.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { db } from '../../db/db'
import { todayISO } from '../../lib/dates'
import { XP } from '../../lib/academy'
import { useAcademyData } from '../../lib/useAcademy'
import { BOOKS, chapterKey, findChapter, loadChapter, type Book } from '../../data/academy/books'
import { QUIZ_TOPICS } from '../../data/academy/topics'
import Md from '../../components/Md'
import { markActivity } from '../../db/actions'

const back = 'text-sm text-blue-700 underline dark:text-blue-400'

function BookCard({ b, read }: { b: Book; read: Set<string> }) {
  const done = b.chapters.filter((c) => read.has(chapterKey(b.id, c.id))).length
  return (
    <Link to={`/academy/books/${b.id}`} className="flex items-center gap-3 p-3.5">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-2xl dark:bg-slate-800">{b.icon}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2"><b className="truncate">{b.title}</b><span className="shrink-0 text-xs text-slate-500">{done}/{b.chapters.length}</span></span>
        <span className="block truncate text-xs text-slate-500">{b.about}</span>
        <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><span className="block h-full rounded-full bg-blue-600" style={{ width: `${(done / b.chapters.length) * 100}%` }} /></span>
      </span>
    </Link>
  )
}

export default function BooksScreen() {
  const data = useAcademyData()
  const read = new Set(data?.reads.map((r) => r.id) ?? [])
  return (
    <>
      <Link to="/academy" className={back}>← Академия</Link>
      <h1 className="mb-1 mt-1 text-[1.45rem]">Учебники</h1>
      <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">Главы на 5–10 минут, после главы — квиз. +{XP.chapter} опыта за главу. Непонятное слово — в <Link to="/academy/glossary" className="font-semibold text-blue-700 dark:text-blue-400">словаре</Link>.</p>
      <div className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200 dark:divide-slate-800 dark:bg-slate-900 dark:ring-slate-800">
        {BOOKS.map((b) => <BookCard key={b.id} b={b} read={read} />)}
      </div>
    </>
  )
}

export function BookScreen({ id }: { id?: string }) {
  const params = useParams()
  const b = BOOKS.find((x) => x.id === (id ?? params.book))
  const data = useAcademyData()
  if (!b) return <p>Нет такой книги.</p>
  const read = new Set(data?.reads.map((r) => r.id) ?? [])
  const firstUnread = b.chapters.find((c) => !read.has(chapterKey(b.id, c.id)))
  return (
    <>
      <Link to={id ? '/academy' : '/academy/books'} className={back}>← {id ? 'Академия' : 'Учебники'}</Link>
      <h1 className="mt-1 text-[1.45rem]">{b.icon} {b.title}</h1>
      <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">{b.about}</p>
      {firstUnread && (
        <Link to={`/academy/books/${b.id}/${firstUnread.id}`} className="mb-3 block truncate rounded-2xl bg-blue-700 px-3 py-3 text-center font-bold text-white">
          ▶ {read.size && firstUnread !== b.chapters[0] ? 'Продолжить' : 'Начать'}: {firstUnread.title}
        </Link>
      )}
      <ol className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200 dark:divide-slate-800 dark:bg-slate-900 dark:ring-slate-800">
        {b.chapters.map((c, i) => {
          const done = read.has(chapterKey(b.id, c.id))
          return (
            <li key={c.id}>
              <Link to={`/academy/books/${b.id}/${c.id}`} className="flex items-center gap-3 px-3.5 py-2.5">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${done ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{done ? '✓' : i + 1}</span>
                <span className="min-w-0 flex-1 font-medium">{c.title}</span>
                <span className="shrink-0 text-xs text-slate-500">{c.min} мин</span>
              </Link>
            </li>
          )
        })}
      </ol>
    </>
  )
}

export function ChapterScreen() {
  const { book = '', ch = '' } = useParams()
  const found = findChapter(book, ch)
  const [text, setText] = useState<string | null>(null)
  const data = useAcademyData()
  useEffect(() => {
    let live = true
    setText(null)
    loadChapter(book, ch).then((t) => { if (live) setText(t ?? 'Глава не найдена.') })
    window.scrollTo({ top: 0 })
    return () => { live = false }
  }, [book, ch])
  if (!found) return <p>Нет такой главы.</p>
  const key = chapterKey(book, ch)
  const done = data?.reads.some((r) => r.id === key)
  const topic = QUIZ_TOPICS.find((t) => t.id === found.chapter.topic)
  const markRead = async () => {
    await db.chapterReads.put({ id: key, date: todayISO() })
    await markActivity('practiced')
  }
  return (
    <>
      <Link to={found.book.id === 'vsosh' ? '/academy/vsosh' : `/academy/books/${book}`} className={back}>← {found.book.title}</Link>
      <article className="mt-2">
        {text === null ? <p className="py-10 text-center text-slate-500">Открываю главу…</p> : <Md text={text} className="md text-[16px] leading-relaxed" />}
      </article>
      {text !== null && (
        <div className="mt-6 space-y-2">
          <button type="button" onClick={markRead} disabled={done}
            className={`w-full rounded-2xl py-3 font-bold ${done ? 'bg-green-50 text-green-800 ring-1 ring-green-300 dark:bg-green-950 dark:text-green-300 dark:ring-green-800' : 'bg-blue-700 text-white'}`}>
            {done ? '✓ Прочитано' : `✓ Прочитал · +${XP.chapter} опыта`}
          </button>
          {topic && <Link to={`/academy/quiz?mode=topic&topic=${topic.id}`} className="block rounded-2xl py-3 text-center font-semibold ring-1 ring-slate-300 dark:ring-slate-700">🧠 Проверь себя: квиз «{topic.title}»</Link>}
          <div className="grid grid-cols-2 gap-2">
            {found.prev ? <Link to={`/academy/books/${book}/${found.prev.id}`} className="rounded-xl p-3 text-sm ring-1 ring-slate-200 dark:ring-slate-800">← {found.prev.title}</Link> : <span />}
            {found.next ? <Link to={`/academy/books/${book}/${found.next.id}`} className="rounded-xl p-3 text-right text-sm ring-1 ring-slate-200 dark:ring-slate-800">{found.next.title} →</Link> : <span />}
          </div>
        </div>
      )}
    </>
  )
}
