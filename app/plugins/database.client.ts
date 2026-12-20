// Nuxt plugin: initializes the SQLite database on app startup.
// Runs client-side only (ssr: false in nuxt.config.ts ensures this).
// Uses dynamic import so the Capacitor SQLite module is never evaluated
// during nuxt generate (SSG) on non-native environments.

export default defineNuxtPlugin(async () => {
  try {
    const { databaseService } = await import('../../infrastructure/database/sqlite/DatabaseService')
    await databaseService.init()
    console.log('[Plugin] SQLite database initialized')
  } catch (err) {
    console.error('[Plugin] Failed to initialize SQLite database:', err)
  }
})
