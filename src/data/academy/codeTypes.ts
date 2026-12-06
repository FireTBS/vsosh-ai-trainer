import type { Level } from '../../lib/academy'

export interface CodeTest { in: string; out: string }

export interface CodeTask {
  id: string
  title: string
  level: Level
  topic: string
  statement: string
  starter: string
  solution: string
  tests: CodeTest[]
  /** допуск для чисел; null — точное сравнение строк */
  tol: number | null
  why: string
}
