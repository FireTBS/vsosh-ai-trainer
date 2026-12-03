import { defineConfig, devices } from '@playwright/test'

// Сквозные сценарии на мобильном экране. Запуск: npm run e2e (сначала соберёт приложение).
export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  use: { baseURL: 'http://localhost:4173/', trace: 'off', ...devices['Pixel 7'] },
  webServer: { command: 'npm run build && npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/', reuseExistingServer: true, timeout: 120_000 },
  projects: [{ name: 'mobile-chromium', use: { browserName: 'chromium' } }],
})
