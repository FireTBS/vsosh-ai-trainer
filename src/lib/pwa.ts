import { registerSW } from 'virtual:pwa-register'
import { db } from '../db/db'
import { checkReminders } from './notify'
import { isNative, startNative } from './native'

const CHECK_EVERY_MS = 5 * 60_000

/** Регистрирует service worker и запускает проверку напоминаний, пока приложение открыто. */
export function startPwa() {
  // в Android-приложении файлы уже внутри APK, а напоминания — системные
  if (isNative()) return startNative()
  if (!('serviceWorker' in navigator)) return
  registerSW({ immediate: true })
  const check = async () => {
    try {
      const reg = await navigator.serviceWorker.ready
      await checkReminders(db, reg)
    } catch { /* уведомления недоступны — приложение работает и без них */ }
  }
  setTimeout(check, 3000)
  setInterval(check, CHECK_EVERY_MS)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
}

interface PeriodicSyncManager { register(tag: string, opts: { minInterval: number }): Promise<void> }

/**
 * Фоновые напоминания без сервера: Periodic Background Sync.
 * Работает только в Chrome/Edge на Android и компьютере, когда приложение установлено.
 * Возвращает true, если удалось включить.
 */
export async function enableBackgroundReminders(): Promise<boolean> {
  try {
    const reg = await navigator.serviceWorker.ready
    const ps = (reg as ServiceWorkerRegistration & { periodicSync?: PeriodicSyncManager }).periodicSync
    if (!ps) return false
    const status = await navigator.permissions.query({ name: 'periodic-background-sync' as PermissionName })
    if (status.state !== 'granted') return false
    await ps.register('reminders', { minInterval: 4 * 60 * 60_000 })
    return true
  } catch {
    return false
  }
}

export function applyTheme(theme: 'system' | 'light' | 'dark') {
  const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
}
