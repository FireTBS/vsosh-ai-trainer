/** Убирает из трейсбэка внутренние кадры Pyodide, оставляя строки из скрипта пользователя. */
export function cleanTraceback(msg: string): string {
  const lines = msg.split('\n')
  const start = lines.findIndex((l) => l.includes('File "script.py"'))
  if (start < 0) return msg
  return ['Traceback (most recent call last):', ...lines.slice(start)].join('\n').trimEnd()
}
