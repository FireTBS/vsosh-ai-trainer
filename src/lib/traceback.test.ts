import { describe, expect, it } from 'vitest'
import { cleanTraceback } from './traceback'

describe('cleanTraceback', () => {
  it('оставляет только кадры скрипта пользователя', () => {
    const msg = [
      'Traceback (most recent call last):',
      '  File "/lib/python314.zip/_pyodide/_base.py", line 619, in eval_code_async',
      '    await CodeRunner(',
      '  File "script.py", line 3, in <module>',
      'ZeroDivisionError: division by zero',
    ].join('\n')
    expect(cleanTraceback(msg)).toBe(
      'Traceback (most recent call last):\n  File "script.py", line 3, in <module>\nZeroDivisionError: division by zero',
    )
  })
  it('не трогает сообщение без кадров скрипта', () => {
    expect(cleanTraceback('SyntaxError')).toBe('SyntaxError')
  })
})
