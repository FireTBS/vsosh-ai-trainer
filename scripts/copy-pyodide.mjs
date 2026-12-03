// Копирует ядро Pyodide из node_modules в public/pyodide, чтобы оно раздавалось вместе с приложением.
// Пакеты (numpy, pandas, scikit-learn) скачиваются при первом импорте с CDN jsDelivr той же версии.
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const src = 'node_modules/pyodide'
const dst = 'public/pyodide'
const files = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']
mkdirSync(dst, { recursive: true })
for (const f of files) cpSync(`${src}/${f}`, `${dst}/${f}`)
const version = JSON.parse(readFileSync(`${src}/package.json`, 'utf8')).version
writeFileSync(`${dst}/version.json`, JSON.stringify({ version }))
if (!existsSync(`${dst}/pyodide.mjs`)) process.exit(1)
console.log(`Pyodide ${version} скопирован в ${dst}`)
