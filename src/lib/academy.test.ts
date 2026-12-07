import { describe, expect, it } from 'vitest'
import {
  START_RATING, academyStreak, checkAnswer, dailyState, examPassed, examQuestions, levelOfRating, nextCard, parseNum,
  pickQuestions, playerLevel, topicSkills, totalXp, type Question,
} from './academy'
import type { QuizAnswer } from '../db/types'
import { ALL_QUESTIONS, HAND } from '../data/academy/bank'
import { QUIZ_TOPICS } from '../data/academy/topics'
import { LOGIC, checkLogic, puzzleOfDay } from '../data/academy/logic'
import { BOOKS, TOPIC_CHAPTER, findChapter, loadChapter } from '../data/academy/books'
import { CODE_TASKS } from '../data/academy/codeTasks'

const ans = (over: Partial<QuizAnswer>): QuizAnswer => ({ id: Math.random().toString(), qid: 'q', topic: 'val', level: 2, date: '2026-12-07', at: '', ok: true, mode: 'warmup', ...over })

describe('рейтинг и уровни', () => {
  it('верные ответы поднимают рейтинг, неверные опускают', () => {
    const up = topicSkills(Array.from({ length: 10 }, () => ans({ ok: true }))).get('val')!
    const down = topicSkills(Array.from({ length: 10 }, () => ans({ ok: false }))).get('val')!
    expect(up.rating).toBeGreaterThan(START_RATING)
    expect(down.rating).toBeLessThan(START_RATING)
    expect(up.recent).toBe(10)
  })
  it('пороги уровней', () => {
    expect(levelOfRating(1000)).toBe(1)
    expect(levelOfRating(1100)).toBe(2)
    expect(levelOfRating(1300)).toBe(3)
  })
})

describe('подбор вопросов', () => {
  it('выдаёт n разных вопросов, в теме — только из темы', () => {
    const qs = pickQuestions({ questions: ALL_QUESTIONS, answers: [], cards: [], today: '2026-12-07', n: 10, topic: 'trees' })
    expect(qs).toHaveLength(10)
    expect(new Set(qs.map((q) => q.id)).size).toBe(10)
    expect(qs.every((q) => q.topic === 'trees')).toBe(true)
  })
  it('экзамен — вопросы одного уровня и темы', () => {
    const qs = examQuestions(ALL_QUESTIONS, 'val', 2)
    expect(qs.length).toBeGreaterThan(0)
    expect(qs.every((q) => q.topic === 'val' && q.level === 2)).toBe(true)
    expect(examPassed(10, 12)).toBe(true)
    expect(examPassed(9, 12)).toBe(false)
  })
})

describe('повторения', () => {
  const q = { id: 'x', topic: 'val' } as Question
  it('ошибка — ящик 1 на завтра, верный ответ двигает дальше, после 5-го — уходит', () => {
    const c1 = nextCard(undefined, q, false, '2026-12-07')!
    expect(c1).toMatchObject({ box: 1, due: '2026-12-08' })
    const c2 = nextCard(c1, q, true, '2026-12-08')!
    expect(c2).toMatchObject({ box: 2, due: '2026-12-10' })
    expect(nextCard({ ...c2, box: 5 }, q, true, '2026-12-10')).toBeNull()
    expect(nextCard(undefined, q, true, '2026-12-07')).toBeNull()
  })
})

describe('проверка ответа', () => {
  it('дроби и запятые', () => {
    expect(parseNum('3/4')).toBe(0.75)
    expect(parseNum('0,75')).toBe(0.75)
    const q = { ans: ['0.67'] } as Question
    expect(checkAnswer(q, '0,67')).toBe(true)
    expect(checkAnswer(q, '0.7')).toBe(false)
    expect(checkAnswer({ ans: ['0.5'], tol: 0.01 } as Question, '1/2')).toBe(true)
    expect(checkAnswer({ ans: 2, opts: ['a', 'b', 'c'] } as Question, 2)).toBe(true)
  })
})

describe('мотивация', () => {
  it('серия и задание дня', () => {
    const a = [...Array.from({ length: 15 }, () => ans({ date: '2026-12-06' })), ...Array.from({ length: 15 }, () => ans({ date: '2026-12-07' }))]
    expect(academyStreak('2026-12-07', a, [])).toBe(2)
    expect(academyStreak('2026-12-08', a, [])).toBe(2)
    expect(academyStreak('2026-12-09', a, [])).toBe(0)
    expect(dailyState('2026-12-07', a, [{ id: 'p', date: '2026-12-07', ok: true, hint: false }], []).done).toBe(true)
  })
  it('опыт и уровень игрока', () => {
    expect(totalXp([ans({ ok: true, level: 1 })], [], [{ id: 'ml/x', date: '' }], [])).toBe(7 + 20)
    expect(playerLevel(0).level).toBe(1)
    expect(playerLevel(100).level).toBe(2)
  })
})

describe('контент', () => {
  it('у всех вопросов есть разбор, тема и корректный ответ; id уникальны', () => {
    const topics = new Set(QUIZ_TOPICS.map((t) => t.id))
    expect(new Set(ALL_QUESTIONS.map((q) => q.id)).size).toBe(ALL_QUESTIONS.length)
    expect(ALL_QUESTIONS.length).toBeGreaterThan(4000)
    expect(HAND.length).toBeGreaterThan(250)
    for (const q of ALL_QUESTIONS) {
      expect(topics.has(q.topic), q.id).toBe(true)
      expect(q.why.length, q.id).toBeGreaterThan(10)
      if (typeof q.ans === 'number') expect(q.opts?.[q.ans], q.id).toBeDefined()
      else expect(q.ans.length, q.id).toBeGreaterThan(0)
    }
  })
  it('логика: уникальные id, ответы принимаются, задача дня стабильна', () => {
    expect(new Set(LOGIC.map((p) => p.id)).size).toBe(LOGIC.length)
    for (const p of LOGIC) for (const a of p.accept) expect(checkLogic(p, a), p.id).toBe(true)
    expect(puzzleOfDay('2026-12-07').id).toBe(puzzleOfDay('2026-12-07').id)
    expect(puzzleOfDay('2026-12-07').id).not.toBe(puzzleOfDay('2026-12-08').id)
  })
  it('у каждой главы есть текст, у каждой темы — глава', async () => {
    for (const b of BOOKS) for (const c of b.chapters) {
      const text = await loadChapter(b.id, c.id)
      expect(text, `${b.id}/${c.id}`).toMatch(/^# /)
    }
    for (const t of QUIZ_TOPICS) expect(findChapter(...(TOPIC_CHAPTER[t.id].split('/') as [string, string])), t.id).not.toBeNull()
  })
  it('задачи с кодом: у каждой есть тесты и эталон', () => {
    for (const t of CODE_TASKS) {
      expect(t.tests.length, t.id).toBeGreaterThanOrEqual(3)
      expect(t.solution.length, t.id).toBeGreaterThan(20)
    }
  })
})

import { OPT_WHY } from '../data/academy/opt_why'
describe('разборы вариантов', () => {
  it('у каждого объяснения столько же пунктов, сколько вариантов, а у верного пусто', () => {
    for (const [id, w] of Object.entries(OPT_WHY)) {
      const q = HAND.find((x) => x.id === id)!
      expect(q, id).toBeTruthy()
      expect(w.length, id).toBe(q.opts!.length)
      expect(w[q.ans as number], id).toBe('')
      expect(w.filter((x) => x).length, id).toBe(q.opts!.length - 1)
    }
  })
})
