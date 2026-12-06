// Кнопка «Спросить ИИ»: подсказка к задаче, подробный разбор вопроса или проверка сочинения.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { askClaude, getAiKey, type AiMode } from '../lib/ai'
import Md from './Md'

const LABEL: Record<AiMode, string> = {
  hint: '🤖 Подсказка от ИИ (без готового решения)',
  explain: '🤖 Объясни подробнее',
  essay: '🤖 Проверить сочинение',
  free: '🤖 Спросить ИИ',
}

export default function AiHelp({ mode, build, label }: { mode: AiMode; build: () => string; label?: string }) {
  const [ans, setAns] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const hasKey = !!getAiKey()
  const ask = async () => {
    setBusy(true); setErr('')
    try { setAns(await askClaude(mode, build())) } catch (e) { setErr(e instanceof Error ? e.message : String(e)) } finally { setBusy(false) }
  }
  if (!hasKey) {
    return <p className="mt-3 text-xs text-slate-500">🤖 ИИ-наставник: добавь свой ключ Claude API в <Link to="/settings" className="underline">настройках</Link>, и здесь появятся подсказки.</p>
  }
  return (
    <div className="mt-3">
      <button type="button" onClick={ask} disabled={busy} className="w-full rounded-xl py-3 font-semibold ring-1 ring-violet-300 text-violet-800 disabled:opacity-50 dark:text-violet-300 dark:ring-violet-800">
        {busy ? '⏳ Думаю…' : ans ? '🔄 Спросить ещё раз' : (label ?? LABEL[mode])}
      </button>
      {err && <p className="mt-2 text-sm text-red-700 dark:text-red-400">{err}</p>}
      {ans && <div className="mt-2 rounded-xl bg-violet-50 p-3 dark:bg-violet-950/50"><Md text={ans} /></div>}
    </div>
  )
}
