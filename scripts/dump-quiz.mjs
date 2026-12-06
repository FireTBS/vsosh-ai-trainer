// Печатает все вопросы Академии в JSON (для scripts/check_quiz.py)
import { readdirSync } from 'node:fs'
const dir = new URL('../src/data/academy/', import.meta.url)
const all = []
for (const f of readdirSync(dir).filter((f) => /^q_.*\.ts$/.test(f))) {
  const m = await import(new URL(f, dir))
  for (const v of Object.values(m)) if (Array.isArray(v)) all.push(...v)
}
process.stdout.write(JSON.stringify(all))
