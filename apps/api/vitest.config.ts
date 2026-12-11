import swc from 'unplugin-swc'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  // Un processus par fichier : arrêter un thread pendant que le moteur natif de Prisma démarre fait avorter vitest
  test: { globals: true, pool: 'forks' },
})
