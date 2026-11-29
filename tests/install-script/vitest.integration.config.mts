import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))

export default defineConfig({
  root,
  test: {
    environment: 'node',
    include: ['tests/install-script/install.integration.test.mts'],
    testTimeout: 240000,
    hookTimeout: 240000,
  },
})
