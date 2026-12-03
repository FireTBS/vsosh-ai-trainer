import type { CapacitorConfig } from '@capacitor/cli'

// Android-приложение (APK) из той же сборки, что и сайт: файлы приложения лежат внутри APK и работают офлайн.
const config: CapacitorConfig = {
  appId: 'io.github.firetbs.vsoshai',
  appName: 'ВсОШ-ИИ Тренер',
  webDir: 'dist',
  android: { allowMixedContent: false },
}

export default config
