// Сбор состояния и показ напоминаний. Работает и на странице, и в service worker.
import type { TrainerDB } from '../db/db'
import { ensureTodayPlan, planFor } from '../db/actions'
import { isBackupDue } from './backup'
import { STAGE_NAMES, daysBetween, todayISO } from './dates'
import { dueCards } from './leitner'
import { dueReminders, type Reminder } from './reminders'

interface Shower {
  showNotification(title: string, options?: NotificationOptions): Promise<void>
}

export async function checkReminders(db: TrainerDB, shower: Shower, now: Date = new Date()): Promise<Reminder[]> {
  const settings = await db.settings.get('settings')
  const profile = await db.profile.get('me')
  if (!settings?.notifications || !profile) return []
  if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') return []
  const today = todayISO(now)
  await ensureTodayPlan(db, today)
  const plan = await planFor(today, db)
  const cards = await db.errorCards.toArray()
  const sent = new Set((await db.reminders.toArray()).map((r) => r.tag))

  const list = dueReminders({
    now,
    enabled: true,
    quietStart: profile.quietHoursStart,
    quietEnd: profile.quietHoursEnd,
    dueReviews: dueCards(cards, today).length,
    planTasks: plan.filter((i) => i.type === 'task' && i.status === 'planned').length,
    isRestDay: plan.length > 0 && plan.every((i) => i.type === 'rest'),
    isMockDay: plan.some((i) => i.type === 'mock'),
    stages: (Object.keys(profile.stageDates) as (keyof typeof profile.stageDates)[]).map((k) => {
      const s = profile.stageDates[k]
      return { name: STAGE_NAMES[k], daysLeft: s.start && s.start >= today ? daysBetween(today, s.start) : null }
    }),
    backupDue: isBackupDue(settings, today),
    sent,
  })
  for (const r of list) {
    await shower.showNotification(r.title, { body: r.body, tag: r.tag, icon: 'pwa-192.png', badge: 'pwa-192.png', data: { url: r.url } })
    await db.reminders.put({ tag: r.tag, at: now.toISOString() })
  }
  // старые отметки чистим, чтобы таблица не росла
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000).toISOString()
  await db.reminders.where('at').below(weekAgo).delete()
  return list
}
