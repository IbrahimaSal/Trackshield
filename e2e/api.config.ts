import { resolve } from 'node:path'
import { defineConfig } from '@playwright/test'

// Tests end to end de l'API. Ils demandent une base PostgreSQL migrée :
//   docker compose up -d postgres && pnpm db:migrate
// Une autre base peut être indiquée avec E2E_DATABASE_URL.
const DATABASE_URL = process.env['E2E_DATABASE_URL'] ?? 'postgresql://trackshield:trackshield@localhost:5432/trackshield'
const PORT = 3100

export default defineConfig({
  testDir: resolve(__dirname, 'api'),
  outputDir: resolve(__dirname, '../test-results'),
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}` },
  webServer: {
    command: 'node dist/main.js',
    cwd: resolve(__dirname, '../apps/api'),
    port: PORT,
    env: { ...(process.env as Record<string, string>), DATABASE_URL, PORT: String(PORT) },
  },
})
