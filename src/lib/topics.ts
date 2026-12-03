import type { AttemptResult, Topic, TopicLevel } from '../db/types'

/** Покрытие: доля тем с уровнем 2 и выше (метрика из раздела 1 ТЗ). */
export function coverage(topics: Topic[]): number {
  if (topics.length === 0) return 0
  return topics.filter((t) => t.level >= 2).length / topics.length
}

/**
 * Вес темы для плана (раздел 10): priority × (4 − level) × срочность.
 * Срочность растёт, когда до этапа мало дней, а тема не покрыта (level < 2).
 * daysToStage = null: дата неизвестна, срочность 1.
 */
export function urgency(level: TopicLevel, daysToStage: number | null): number {
  if (daysToStage === null || level >= 2) return 1
  if (daysToStage <= 7) return 2
  if (daysToStage <= 30) return 1.5
  return 1
}

export function topicWeight(t: Topic, daysToStage: number | null = null): number {
  return t.priority * (4 - t.level) * urgency(t.level, daysToStage)
}

/** Слабые темы: наибольший вес первыми, только с ненулевым весом. */
export function weakTopics(topics: Topic[], limit = 5, daysToStage: number | null = null): Topic[] {
  return topics
    .filter((t) => t.level < 4)
    .sort((a, b) => topicWeight(b, daysToStage) - topicWeight(a, daysToStage) || a.name.localeCompare(b.name))
    .slice(0, limit)
}

/**
 * Автоматическое изменение уровня по результату задачи (F2).
 * Решил сам задачу сложности ≥ level+1 → уровень +1.
 * Не решил задачу сложности ≤ level → уровень −1.
 * С подсказкой уровень не меняется.
 */
export function levelAfterAttempt(level: TopicLevel, difficulty: number, result: AttemptResult): TopicLevel {
  if (result === 'solved' && difficulty >= level + 1) return Math.min(4, level + 1) as TopicLevel
  if (result === 'failed' && difficulty <= level) return Math.max(0, level - 1) as TopicLevel
  return level
}

export const LEVEL_NAMES = ['не знаю', 'слышал', 'решаю простое', 'уверенно', 'олимпиадный уровень']
