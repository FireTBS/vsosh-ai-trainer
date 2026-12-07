// Проверка Арены: стартовые решения проходят через настоящий харнесс и получают оценку.
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const { COMPS, arenaHarness, RESULT_MARK } = await import('../src/data/academy/arena.ts')
let bad = 0
for (const c of COMPS) {
  const src = arenaHarness(c, c.starter).replaceAll("'/arena/", `'${join(mkdtempSync(join(tmpdir(), 'arena-')), 'a')}/`)
  const out = execFileSync('python3', ['-I', '-'], { input: src, encoding: 'utf8', maxBuffer: 1 << 26 })
  const line = out.split('\n').find((l) => l.startsWith(RESULT_MARK))
  const r = line ? JSON.parse(line.slice(RESULT_MARK.length)) : { error: 'нет результата' }
  if (r.error || typeof r.score !== 'number') { bad++; console.log('✗', c.id, r.error) } else console.log('✓', c.id, r.score.toFixed(4), 'медали', c.medals.join(' / '))
}
process.exit(bad ? 1 : 0)
