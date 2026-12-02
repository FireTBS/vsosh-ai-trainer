import type { BusySlot, Profile } from '../db/types'

function minutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** Длительность слота в часах. Слот через полночь не поддерживаем: считаем 0. */
export function slotHours(slot: BusySlot): number {
  const diff = minutes(slot.to) - minutes(slot.from)
  return diff > 0 ? diff / 60 : 0
}

/** Часы ЕГЭ и репетиторов в неделю (только слоты, отмеченные как нагрузка). */
export function externalLoadHours(profile: Profile): number {
  return profile.busySlots.filter((s) => s.countsAsLoad).reduce((sum, s) => sum + slotHours(s), 0)
}

/**
 * Сколько часов реально остаётся на олимпиаду с учётом лимита общей нагрузки.
 * При превышении сокращаются олимпиадные часы (F8), а не что-то другое.
 */
export function effectiveOlympiadHours(profile: Profile): number {
  const free = Math.max(0, profile.loadLimitHours - externalLoadHours(profile))
  return Math.min(profile.weeklyHours, free)
}
