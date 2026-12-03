// Интеграция с Android-приложением (Capacitor). В браузере все функции безопасно ничего не делают.
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { db } from '../db/db'
import { todayISO } from './dates'
import { nativeSchedule } from './nativeSchedule'

export const isNative = () => Capacitor.isNativePlatform()

/** Пересоздаёт все запланированные уведомления на 14 дней вперёд. */
export async function rescheduleNative(): Promise<number> {
  if (!isNative()) return 0
  const [profile, settings, cards] = await Promise.all([db.profile.get('me'), db.settings.get('settings'), db.errorCards.toArray()])
  if (!profile || !settings) return 0
  const pending = await LocalNotifications.getPending()
  if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) })
  const notes = nativeSchedule({ profile, settings, cards, today: todayISO(), now: new Date() })
  if (notes.length === 0) return 0
  const perm = await LocalNotifications.checkPermissions()
  if (perm.display !== 'granted') return 0
  await LocalNotifications.schedule({
    notifications: notes.map((n) => ({
      id: n.id, title: n.title, body: n.body, schedule: { at: n.at, allowWhileIdle: true }, extra: { url: n.url },
    })),
  })
  return notes.length
}

export async function requestNativeNotifications(): Promise<boolean> {
  const p = await LocalNotifications.requestPermissions()
  return p.display === 'granted'
}

export async function testNativeNotification() {
  await LocalNotifications.schedule({
    notifications: [{ id: 9999, title: 'Проверка напоминаний', body: 'Если ты это видишь, уведомления работают.', schedule: { at: new Date(Date.now() + 5000) } }],
  })
}

export function startNative() {
  LocalNotifications.addListener('localNotificationActionPerformed', (e) => {
    const url = e.notification.extra?.url as string | undefined
    if (url) window.location.hash = url.replace(/^#/, '')
  })
  const run = () => { rescheduleNative().catch(() => {}) }
  run()
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') run() })
}

/** Сохранить файл: в браузере — скачивание, в приложении — системное «Поделиться» (Диск, Telegram, Файлы). */
export async function saveFile(name: string, text: string, mime: string) {
  if (isNative()) {
    const res = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 })
    await Share.share({ title: name, url: res.uri, dialogTitle: 'Сохранить файл' })
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: mime }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}
