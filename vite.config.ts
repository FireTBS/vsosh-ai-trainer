import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// base: './' позволяет открыть сборку из подпапки (GitHub Pages)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'node',
    setupFiles: ['./src/test-setup.ts'],
  },
} as Parameters<typeof defineConfig>[0])
