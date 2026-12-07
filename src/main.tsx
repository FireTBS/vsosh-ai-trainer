import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ensureSeeded } from './db/db'
import { markActivity } from './db/actions'
import { db } from './db/db'
import { applyTheme, startPwa } from './lib/pwa'

if ((window as unknown as { VsoshAndroid?: unknown }).VsoshAndroid) document.documentElement.classList.add('in-apk')
applyTheme('system')
ensureSeeded()
  .then(async () => {
    await markActivity('visited')
    const theme = (await db.settings.get('settings'))?.theme ?? 'system'
    applyTheme(theme)
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', async () =>
      applyTheme((await db.settings.get('settings'))?.theme ?? 'system'))
  })
  .finally(() => {
  startPwa()
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
