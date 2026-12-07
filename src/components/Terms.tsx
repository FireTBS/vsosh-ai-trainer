// Кнопки «Что такое …?» по терминам из текста задачи: объяснение на пальцах и ссылка на главу учебника.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { termsIn } from '../data/academy/glossary'
import { BOOKS } from '../data/academy/books'
import Md from './Md'

const chapterTitle = (ch: string) => {
  const [b, c] = ch.split('/')
  return BOOKS.find((x) => x.id === b)?.chapters.find((y) => y.id === c)?.title
}

export default function Terms({ text, className = '' }: { text: string; className?: string }) {
  const terms = termsIn(text)
  const [open, setOpen] = useState<string | null>(null)
  if (!terms.length) return null
  const t = terms.find((x) => x.id === open)
  return (
    <div className={className}>
      <div className="flex flex-wrap gap-1.5">
        {terms.map((x) => (
          <button key={x.id} type="button" onClick={() => setOpen(open === x.id ? null : x.id)}
            className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${open === x.id ? 'bg-blue-700 text-white' : 'bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200'}`}>
            ? {x.term}
          </button>
        ))}
      </div>
      {t && (
        <div className="mt-2 rounded-xl bg-blue-50/70 p-3 text-sm dark:bg-blue-950/50">
          <p className="mb-1 font-bold">Что такое {t.term}</p>
          <Md text={t.def} />
          {t.ch && <Link to={`/academy/books/${t.ch}`} className="mt-1.5 inline-block font-semibold text-blue-700 underline dark:text-blue-300">📖 Подробно: {chapterTitle(t.ch) ?? 'глава учебника'} →</Link>}
        </div>
      )}
    </div>
  )
}
