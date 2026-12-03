/// <reference lib="webworker" />
// Service worker: офлайн (Workbox) и напоминания через Periodic Background Sync.
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { CacheFirst } from 'workbox-strategies'
import { ExpirationPlugin } from 'workbox-expiration'
import { clientsClaim } from 'workbox-core'
import { db } from './db/db'
import { checkReminders } from './lib/notify'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: (string | { url: string; revision: string | null })[] }

self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))

// Ядро Python (~12 МБ) и пакеты numpy/pandas/sklearn кэшируются при первом использовании
registerRoute(
  ({ url }) => url.pathname.includes('/pyodide/') || (url.hostname === 'cdn.jsdelivr.net' && url.pathname.startsWith('/pyodide/')),
  new CacheFirst({ cacheName: 'pyodide', plugins: [new ExpirationPlugin({ maxEntries: 200 })] }),
)

interface PeriodicSyncEvent extends ExtendableEvent { tag: string }
self.addEventListener('periodicsync', ((e: PeriodicSyncEvent) => {
  if (e.tag === 'reminders') e.waitUntil(checkReminders(db, self.registration))
}) as EventListener)

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = new URL((e.notification.data?.url as string) ?? '#/', self.registration.scope).href
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const client = all[0] as WindowClient | undefined
    if (client) { await client.navigate(url).catch(() => null); return void (await client.focus()) }
    await self.clients.openWindow(url)
  })())
})
