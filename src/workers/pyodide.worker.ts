/// <reference lib="webworker" />
import { cleanTraceback } from '../lib/traceback'

// Python в отдельном потоке: бесконечный цикл не вешает вкладку, его можно остановить, завершив воркер.

export type ToWorker =
  | { type: 'init'; indexURL: string }
  | { type: 'run'; id: number; code: string }
  | { type: 'writeFile'; path: string; data: ArrayBuffer }

export type FromWorker =
  | { type: 'ready'; version: string; python: string }
  | { type: 'status'; text: string }
  | { type: 'stdout'; text: string }
  | { type: 'stderr'; text: string }
  | { type: 'done'; id: number; ok: boolean; error?: string }
  | { type: 'fatal'; error: string }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Pyodide = any

const post = (m: FromWorker) => self.postMessage(m)
let pyodide: Pyodide | null = null

async function init(indexURL: string) {
  try {
    const { version } = await (await fetch(indexURL + 'version.json')).json()
    const mod = await import(/* @vite-ignore */ indexURL + 'pyodide.mjs')
    pyodide = await mod.loadPyodide({
      indexURL,
      // ядро раздаётся с нашего сайта, пакеты — с CDN той же версии
      packageBaseUrl: `https://cdn.jsdelivr.net/pyodide/v${version}/full/`,
    })
    pyodide.setStdout({ batched: (text: string) => post({ type: 'stdout', text }) })
    pyodide.setStderr({ batched: (text: string) => post({ type: 'stderr', text }) })
    const python = pyodide.runPython('import sys; sys.version.split()[0]')
    post({ type: 'ready', version, python })
  } catch (e) {
    post({ type: 'fatal', error: String(e) })
  }
}

async function run(id: number, code: string) {
  if (!pyodide) return post({ type: 'done', id, ok: false, error: 'Python ещё не загружен' })
  try {
    await pyodide.loadPackagesFromImports(code, {
      messageCallback: (msg: string) => post({ type: 'status', text: msg }),
      errorCallback: (msg: string) => post({ type: 'stderr', text: msg }),
    })
    const globals = pyodide.globals.get('dict')()
    try {
      await pyodide.runPythonAsync(code, { globals, filename: 'script.py' })
    } finally {
      globals.destroy()
    }
    post({ type: 'done', id, ok: true })
  } catch (e) {
    post({ type: 'done', id, ok: false, error: cleanTraceback(e instanceof Error ? e.message : String(e)) })
  }
}

self.onmessage = (ev: MessageEvent<ToWorker>) => {
  const m = ev.data
  if (m.type === 'init') init(m.indexURL)
  else if (m.type === 'run') run(m.id, m.code)
  else if (m.type === 'writeFile' && pyodide) pyodide.FS.writeFile(m.path, new Uint8Array(m.data))
}

