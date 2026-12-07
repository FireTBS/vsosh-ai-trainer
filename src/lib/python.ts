import type { FromWorker, ToWorker } from '../workers/pyodide.worker'

export type RunnerState = 'loading' | 'ready' | 'running' | 'error'

export interface RunnerEvents {
  onState: (s: RunnerState, info?: string) => void
  onOutput: (text: string, kind: 'out' | 'err' | 'info' | 'result') => void
}

/** Управляет воркером с Pyodide. stop() завершает воркер и поднимает новый. */
export class PythonRunner {
  private worker: Worker | null = null
  private nextId = 1
  private pending: ((ok: boolean) => void) | null = null
  private files: { path: string; data: ArrayBuffer }[] = []
  private ev: RunnerEvents
  constructor(ev: RunnerEvents) {
    this.ev = ev
    this.start()
  }

  private start() {
    this.ev.onState('loading')
    const w = new Worker(new URL('../workers/pyodide.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = (e: MessageEvent<FromWorker>) => this.handle(e.data)
    w.onerror = (e) => this.ev.onState('error', e.message)
    const indexURL = new URL('pyodide/', document.baseURI).href
    w.postMessage({ type: 'init', indexURL } satisfies ToWorker)
    this.worker = w
  }

  private handle(m: FromWorker) {
    switch (m.type) {
      case 'ready':
        // файлы, загруженные до перезапуска, возвращаем в новый воркер
        for (const f of this.files) this.worker?.postMessage({ type: 'writeFile', path: f.path, data: f.data.slice(0) } satisfies ToWorker)
        return this.ev.onState('ready', `Pyodide ${m.version}, Python ${m.python}`)
      case 'status': return this.ev.onOutput(m.text + '\n', 'info')
      case 'stdout': return this.ev.onOutput(m.text + '\n', 'out')
      case 'stderr': return this.ev.onOutput(m.text + '\n', 'err')
      case 'fatal': return this.ev.onState('error', m.error)
      case 'done':
        if (!m.ok && m.error) this.ev.onOutput(m.error + '\n', 'err')
        if (m.ok && m.result !== undefined) this.ev.onOutput(m.result + '\n', 'result')
        this.ev.onState('ready')
        this.pending?.(m.ok)
        this.pending = null
    }
  }

  /** ns — имя пространства имён: с ним переменные сохраняются между запусками */
  run(code: string, ns?: string): Promise<boolean> {
    this.ev.onState('running')
    return new Promise((resolve) => {
      this.pending = resolve
      this.worker?.postMessage({ type: 'run', id: this.nextId++, code, ns } satisfies ToWorker)
    })
  }

  addFile(name: string, data: ArrayBuffer) {
    const path = `/home/pyodide/${name}`
    this.files = [...this.files.filter((f) => f.path !== path), { path, data }]
    this.worker?.postMessage({ type: 'writeFile', path, data: data.slice(0) } satisfies ToWorker)
  }

  stop() {
    this.worker?.terminate()
    this.pending?.(false)
    this.pending = null
    this.ev.onOutput('⛔ Выполнение остановлено. Python перезапускается…\n', 'info')
    this.start()
  }

  dispose() {
    this.worker?.terminate()
    this.worker = null
  }
}
