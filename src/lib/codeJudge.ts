// Проверка решений задач с кодом: Python-обвязка запускает решение на каждом тесте внутри Pyodide
// и печатает строку-результат с маркером. Сравнение — по токенам, числа с допуском.
import type { CodeTest } from '../data/academy/codeTypes'

export const RESULT_MARK = '@@JUDGE '

export interface TestResult { i: number; ok: boolean; err: string | null; out: string; ms: number }

export function buildHarness(src: string, tests: CodeTest[], tol: number | null): string {
  return `
import sys as __s, io as __io, json as __j, time as __t, traceback as __tb
__SRC = __j.loads(${JSON.stringify(JSON.stringify(src))})
__TESTS = __j.loads(${JSON.stringify(JSON.stringify(tests))})
__TOL = ${tol === null ? 'None' : String(tol)}
def __same(a, b):
    if a == b: return True
    if __TOL is None: return False
    try:
        x, y = float(a), float(b)
    except ValueError:
        return False
    return abs(x - y) <= __TOL * max(1.0, abs(y))
def __cmp(out, exp):
    a, b = out.split(), exp.split()
    return len(a) == len(b) and all(__same(x, y) for x, y in zip(a, b))
__code = compile(__SRC, 'solution.py', 'exec')
for __i, __case in enumerate(__TESTS):
    __buf = __io.StringIO(); __old = __s.stdout; __err = None
    __s.stdin = __io.StringIO(__case['in']); __s.stdout = __buf
    __t0 = __t.time()
    try:
        exec(__code, {'__name__': '__main__'})
    except SystemExit:
        pass
    except BaseException as __e:
        __tbl = __tb.extract_tb(__e.__traceback__)
        __line = next((f.lineno for f in reversed(__tbl) if f.filename == 'solution.py'), None)
        __err = type(__e).__name__ + ': ' + str(__e) + (f' (строка {__line})' if __line else '')
    finally:
        __s.stdout = __old; __s.stdin = __s.__stdin__
    __o = __buf.getvalue()
    print(${JSON.stringify(RESULT_MARK)} + __j.dumps({'i': __i, 'ok': __err is None and __cmp(__o, __case['out']), 'err': __err, 'out': __o[:2000], 'ms': int((__t.time() - __t0) * 1000)}))
`
}

export function parseResult(line: string): TestResult | null {
  if (!line.startsWith(RESULT_MARK)) return null
  try { return JSON.parse(line.slice(RESULT_MARK.length)) as TestResult } catch { return null }
}
