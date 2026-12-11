import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from '@playwright/test'

const venvPython = resolve(__dirname, '../apps/analyzer/.venv/bin/python')
const python = existsSync(venvPython) ? venvPython : 'python3'

export default defineConfig({
  testDir: __dirname,
  // Les tests de l'API ont leur propre configuration (api.config.ts) : ils demandent une base de données
  testIgnore: 'api/**',
  outputDir: resolve(__dirname, '../test-results'),
  workers: 1,
  reporter: 'list',
  // Port dédié pour ne pas entrer en conflit avec un analyseur déjà lancé sur 8000
  webServer: {
    command: `"${python}" -m uvicorn src.main:app --port 8100`,
    cwd: resolve(__dirname, '../apps/analyzer'),
    url: 'http://localhost:8100/health',
    env: { PYTHONDONTWRITEBYTECODE: '1' },
  },
})
