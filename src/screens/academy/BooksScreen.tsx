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
    <Link to={`/academy/books/${b.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <span className="text-3xl">{b.icon}</span>
      <span className="min-w-0 flex-1">
        <b className="block">{b.title}</b>
        <span className="block text-sm text-slate-600 dark:text-slate-400">{b.about}</span>
        <span className="mt-1 block text-xs text-slate-500">{done}/{b.chapters.length} глав прочитано</span>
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
      <h1 className="mb-1 mt-1 text-2xl font-bold">Учебники</h1>
      <p className="mb-4 text-slate-600 dark:text-slate-400">Короткие главы на 5–10 минут: читай на перемене, после главы — квиз по теме. Каждая глава даёт +{XP.chapter} опыта.</p>
      <div className="space-y-2">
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
      <h1 className="mt-1 text-2xl font-bold">{b.icon} {b.title}</h1>
      <p className="mb-4 text-slate-600 dark:text-slate-400">{b.about}</p>
      {firstUnread && (
        <Link to={`/academy/books/${b.id}/${firstUnread.id}`} className="mb-4 block rounded-2xl bg-blue-700 py-4 text-center text-lg font-bold text-white shadow">
          ▶ {read.size && firstUnread !== b.chapters[0] ? 'Продолжить' : 'Начать'}: {firstUnread.title}
        </Link>
      )}
      <ol className="space-y-2">
        {b.chapters.map((c, i) => {
          const done = read.has(chapterKey(b.id, c.id))
          return (
            <li key={c.id}>
              <Link to={`/academy/books/${b.id}/${c.id}`} className="flex items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${done ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{done ? '✓' : i + 1}</span>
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
            className={`w-full rounded-2xl py-4 text-lg font-bold ${done ? 'bg-green-50 text-green-800 ring-1 ring-green-300 dark:bg-green-950 dark:text-green-300 dark:ring-green-800' : 'bg-blue-700 text-white shadow'}`}>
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
