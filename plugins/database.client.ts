// Nuxt plugin: initializes the SQLite database on app startup.
// Runs client-side only (ssr: false in nuxt.config.ts ensures this).

import { databaseService } from '../infrastructure/database/sqlite/DatabaseService'

export default defineNuxtPlugin(async () => {
  try {
    await databaseService.init()
    console.log('[Plugin] SQLite database initialized')
  } catch (err) {
    console.error('[Plugin] Failed to initialize SQLite database:', err)
  }
})
