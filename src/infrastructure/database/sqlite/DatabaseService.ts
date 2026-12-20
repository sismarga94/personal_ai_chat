// SQLite Database Service
// Handles initialization, migration, and provides query/execute primitives.
// Uses @capacitor-community/sqlite via Capacitor bridge.
// All Capacitor imports are dynamic so this module is safe to import during SSG build.

import type { SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite'
import { migrations } from '../migrations/migrations'

const DB_NAME = 'personal_ai_chat'
const DB_VERSION = 2

class DatabaseService {
  private sqlite: SQLiteConnection | null = null
  private db: SQLiteDBConnection | null = null
  private initialized = false
  private initPromise: Promise<void> | null = null

  async init(): Promise<void> {
    if (this.initialized) return
    if (this.initPromise) return this.initPromise

    this.initPromise = this._doInit()
    return this.initPromise
  }

  private async _doInit(): Promise<void> {
    try {
      const { CapacitorSQLite, SQLiteConnection: SQLiteConn } = await import('@capacitor-community/sqlite')
      this.sqlite = new SQLiteConn(CapacitorSQLite)

      // Check if WebView environment needs Jeep-SQLite
      const platform = (await import('@capacitor/core')).Capacitor.getPlatform()
      if (platform === 'web') {
        // For web/dev environment — use in-memory fallback
        const { JeepSqlite } = await import('jeep-sqlite/dist/components/jeep-sqlite')
        customElements.define('jeep-sqlite', JeepSqlite)
        const jeepEl = document.createElement('jeep-sqlite')
        document.body.appendChild(jeepEl)
        await customElements.whenDefined('jeep-sqlite')
        await this.sqlite.initWebStore()
      }

      const consistency = await this.sqlite.checkConnectionsConsistency()
      const isConn = (await this.sqlite.isConnection(DB_NAME, false)).result

      if (isConn) {
        this.db = await this.sqlite.retrieveConnection(DB_NAME, false)
      } else {
        this.db = await this.sqlite.createConnection(
          DB_NAME,
          false,
          'no-encryption',
          DB_VERSION,
          false
        )
      }

      await this.db.open()
      await this._runMigrations()
      this.initialized = true
    } catch (err) {
      this.initPromise = null
      throw new Error(`Database initialization failed: ${err}`)
    }
  }

  private async _runMigrations(): Promise<void> {
    if (!this.db) throw new Error('DB not open')

    // Get current version
    let currentVersion = 0
    try {
      const res = await this.db.query('SELECT MAX(version) as v FROM db_version')
      currentVersion = res.values?.[0]?.v ?? 0
    } catch {
      // db_version table may not exist yet — will be created in migration 1
      currentVersion = 0
    }

    // Run pending migrations in order
    for (const migration of migrations) {
      if (migration.version <= currentVersion) continue

      console.log(`[DB] Running migration v${migration.version}: ${migration.name}`)
      try {
        await this.db.execute('BEGIN TRANSACTION')
        for (const sql of migration.up) {
          await this.db.execute(sql)
        }
        await this.db.execute(
          `INSERT OR REPLACE INTO db_version(version) VALUES (${migration.version})`
        )
        await this.db.execute('COMMIT')
        console.log(`[DB] Migration v${migration.version} complete`)
      } catch (err) {
        await this.db.execute('ROLLBACK')
        throw new Error(`Migration v${migration.version} failed: ${err}`)
      }
    }
  }

  async query<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = []
  ): Promise<T[]> {
    await this.ensureReady()
    const result = await this.db!.query(sql, params as never[])
    return (result.values ?? []) as T[]
  }

  async execute(sql: string, params: unknown[] = []): Promise<void> {
    await this.ensureReady()
    await this.db!.run(sql, params as never[])
  }

  async executeInTransaction(operations: Array<() => Promise<void>>): Promise<void> {
    await this.ensureReady()
    await this.db!.execute('BEGIN TRANSACTION')
    try {
      for (const op of operations) {
        await op()
      }
      await this.db!.execute('COMMIT')
    } catch (err) {
      await this.db!.execute('ROLLBACK')
      throw err
    }
  }

  private async ensureReady(): Promise<void> {
    if (!this.initialized) {
      await this.init()
    }
    if (!this.db) throw new Error('Database not connected')
  }

  async close(): Promise<void> {
    if (this.db && this.sqlite) {
      await this.sqlite.closeConnection(DB_NAME, false)
      this.db = null
      this.initialized = false
      this.initPromise = null
    }
  }
}

// Singleton instance
export const databaseService = new DatabaseService()
