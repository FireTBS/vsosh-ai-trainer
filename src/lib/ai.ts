// ИИ-наставник на ключе Claude API самого ученика. Ключ хранится только на телефоне (localStorage),
// запросы идут напрямую в API Anthropic, без нашего сервера.

const KEY = 'claude-api-key'
export const AI_MODEL = 'claude-opus-5-5'

export function getAiKey(): string {
  try { return localStorage.getItem(KEY) ?? '' } catch { return '' }
}
export function setAiKey(k: string) {
  try { if (k.trim()) localStorage.setItem(KEY, k.trim()); else localStorage.removeItem(KEY) } catch { /* нет хранилища */ }
}

export type AiMode = 'hint' | 'explain' | 'essay' | 'free'

const BASE = 'Ты — наставник одиннадцатиклассника, который готовится к ВсОШ по искусственному интеллекту и к ЕГЭ (профильная математика, информатика, русский) на 90+. Отвечай по-русски, коротко и по делу, формулы в LaTeX между $...$. Не выдумывай факты об олимпиаде и экзамене: если не уверен, так и скажи.'

const SYSTEM: Record<AiMode, string> = {
  hint: `${BASE} Сейчас ученик решает задачу сам. НЕ пиши готовое решение и не переписывай его код целиком. Дай 1–3 наводящие подсказки: что проверить, какая идея или структура данных подходит, где вероятная ошибка (можно назвать строку). Не больше 120 слов.`,
  explain: `${BASE} Ученик уже ответил на вопрос и видел короткий разбор. Объясни глубже: почему верный ответ верен, почему остальные варианты ложны, какая общая идея за этим стоит и как узнать такую задачу на олимпиаде. Приведи один короткий похожий пример. Не больше 250 слов.`,
  essay: `${BASE} Проверь сочинение ЕГЭ по русскому языку (задание 27) по действующим критериям ФИПИ. По каждому критерию: балл, что именно не так (с цитатой), как исправить. Отдельно перечисли орфографические, пунктуационные, грамматические и речевые ошибки с цитатами. В конце — итог и три главных совета. Если в тексте меньше 150 слов, сразу предупреди, что такое сочинение оценивается в 0 баллов.`,
  free: `${BASE} Отвечай на вопрос ученика. Если вопрос про задачу, которую он решает, сначала дай подсказку, а полное решение — только если он прямо попросил.`,
}

export class AiError extends Error {}

export async function askClaude(mode: AiMode, text: string): Promise<string> {
  const apiKey = getAiKey()
  if (!apiKey) throw new AiError('Нет ключа Claude API. Добавь его в «Ещё → Настройки».')
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true })
  try {
    const r = await client.beta.messages.create({
      model: AI_MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: mode === 'essay' ? 'high' : 'low' },
      system: SYSTEM[mode],
      messages: [{ role: 'user', content: text }],
    })
    if (r.stop_reason === 'refusal') throw new AiError('Модель отказалась отвечать на этот запрос.')
    return r.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim() || 'Пустой ответ.'
  } catch (e) {
    if (e instanceof AiError) throw e
    if (e instanceof Anthropic.AuthenticationError) throw new AiError('Ключ не подошёл. Проверь его в настройках.')
    if (e instanceof Anthropic.RateLimitError) throw new AiError('Слишком много запросов, попробуй через минуту.')
    if (e instanceof Anthropic.APIConnectionError) throw new AiError('Нет связи с API. Проверь интернет.')
    if (e instanceof Anthropic.APIError) throw new AiError(`Ошибка API ${e.status ?? ''}: ${e.message}`)
    throw new AiError(String(e))
  }
}
