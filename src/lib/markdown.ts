// Markdown для учебников и квизов: заголовки, списки, таблицы, код, формулы $…$ и $$…$$ (KaTeX).
import katex from 'katex'
import { Marked } from 'marked'

const marked = new Marked({ gfm: true, breaks: false })

function tex(src: string, display: boolean): string {
  try {
    return katex.renderToString(src, { displayMode: display, throwOnError: false })
  } catch {
    return src
  }
}

const cache = new Map<string, string>()

/**
 * Формулы вырезаются до разбора markdown (чтобы `_` и `*` внутри них не превращались в курсив)
 * и подставляются обратно уже готовым html. Внутри блоков кода формулы не ищутся.
 */
export function md(src: string): string {
  const hit = cache.get(src)
  if (hit !== undefined) return hit
  const parts: string[] = []
  const hold = (html: string) => `\u0000${parts.push(html) - 1}\u0000`
  // блоки кода и инлайн-код не трогаем
  const protectedSrc = src.replace(/```[\s\S]*?```|`[^`\n]+`/g, (m) => hold(`\u0001${m}`))
  const withMath = protectedSrc
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, f: string) => hold(tex(f.trim(), true)))
    .replace(/(^|[^\\$])\$([^$\n]+?)\$/g, (_, pre: string, f: string) => pre + hold(tex(f, false)))
  // код возвращаем как есть, чтобы его разобрал marked; формулы — после разбора
  const restoredCode = withMath.replace(/\u0000(\d+)\u0000/g, (m, i: string) => (parts[+i].startsWith('\u0001') ? parts[+i].slice(1) : m))
  const html = (marked.parse(restoredCode) as string).replace(/\u0000(\d+)\u0000/g, (_, i: string) => parts[+i])
  const out = html.replace(/<a href="(https?:[^"]+)"/g, '<a target="_blank" rel="noopener" href="$1"')
  cache.set(src, out)
  return out
}
