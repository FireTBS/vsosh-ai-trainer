// Прогоняет эталонные решения (и намеренно сломанное) через ту же Python-обвязку, что и приложение.
import { execFileSync } from 'node:child_process'
import { CODE_TASKS } from '../src/data/academy/codeTasks.ts'
import { buildHarness, parseResult } from '../src/lib/codeJudge.ts'

let bad = 0
for (const t of CODE_TASKS) {
  for (const [src, expectAll] of [[t.solution, true], ['print(42)\n', false]]) {
    const out = execFileSync('python3', ['-I', '-'], { input: buildHarness(src, t.tests, t.tol), encoding: 'utf8', maxBuffer: 1 << 26 })
    const res = out.split('\n').map(parseResult).filter(Boolean)
    const all = res.length === t.tests.length && res.every((r) => r.ok)
    if (all !== expectAll) { bad++; console.log('FAIL', t.id, expectAll ? 'эталон не прошёл' : 'заглушка прошла', res.filter((r) => !r.ok).slice(0, 2)) }
  }
}
console.log(CODE_TASKS.length, 'задач проверено, ошибок:', bad)
process.exit(bad ? 1 : 0)
