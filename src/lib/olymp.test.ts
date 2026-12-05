import { describe, expect, it } from 'vitest'
import { seedTopics } from '../data/topics'
import { starterTasks } from '../data/starterTasks'
import { PRESETS, sprintPlan, stageWeakTopics } from './olymp'

describe('подготовка к этапу', () => {
  it('все туры из архива ссылаются на задачи стартового набора', () => {
    const have = new Set(starterTasks().map((t) => t.id))
    for (const p of Object.values(PRESETS)) for (const id of p.taskIds) expect(have.has(id), id).toBe(true)
  })

  it('спринт до района: тур, разбор, лёгкий день, этап', () => {
    const plan = sprintPlan('municipal', '2026-12-09', '2026-12-05', seedTopics())
    expect(plan.map((d) => d.kind)).toEqual(['topic', 'tour', 'review', 'light', 'stage'])
    expect(plan[1].presetId).toBe('dist-spb-2025')
    expect(plan[0].date).toBe('2026-12-05')
  })

  it('за 2 дня тур сегодня, за день — только лёгкий день', () => {
    expect(sprintPlan('municipal', '2026-12-09', '2026-12-07', seedTopics()).map((d) => d.kind)).toEqual(['tour', 'light', 'stage'])
    expect(sprintPlan('municipal', '2026-12-09', '2026-12-08', seedTopics()).map((d) => d.kind)).toEqual(['light', 'stage'])
    expect(sprintPlan('municipal', '2026-12-09', '2026-11-01', seedTopics())).toEqual([])
  })

  it('для района не предлагает темы ML-блока', () => {
    expect(stageWeakTopics('municipal', seedTopics(), 4).every((t) => t.blockId !== 'D')).toBe(true)
  })
})
