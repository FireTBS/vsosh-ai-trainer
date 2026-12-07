import type { ReactNode } from 'react'

export default function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="mb-3 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      {title && <h2 className="mb-2 text-[1rem] font-bold">{title}</h2>}
      {children}
    </section>
  )
}
