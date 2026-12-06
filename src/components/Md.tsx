import 'katex/dist/katex.min.css'
import { useMemo } from 'react'
import { md } from '../lib/markdown'

/** Markdown с формулами (учебники, вопросы, разборы). */
export default function Md({ text, className = '' }: { text: string; className?: string }) {
  const html = useMemo(() => md(text), [text])
  return <div className={`md ${className}`} dangerouslySetInnerHTML={{ __html: html }} />
}

/** Блок кода Python */
export function Code({ code }: { code: string }) {
  return <pre className="my-2 overflow-x-auto rounded-xl bg-slate-900 p-3 text-[13px] leading-snug text-slate-100"><code>{code}</code></pre>
}
