// Database migrations
// Each migration has a version number and SQL statements

export interface Migration {
  version: number
  name: string
  up: string[]
}

export const migrations: Migration[] = [
  {
    version: 1,
    name: 'initial_schema',
    up: [
      `CREATE TABLE IF NOT EXISTS conversations (
        id         TEXT PRIMARY KEY NOT NULL,
        title      TEXT NOT NULL,
        summary    TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )`,

      `CREATE TABLE IF NOT EXISTS messages (
        id              TEXT PRIMARY KEY NOT NULL,
        conversation_id TEXT NOT NULL,
        role            TEXT NOT NULL CHECK(role IN ('user','model')),
        content         TEXT NOT NULL,
        sequence_number INTEGER NOT NULL,
        created_at      INTEGER NOT NULL,
        FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
      )`,

      `CREATE INDEX IF NOT EXISTS idx_messages_conv_id
        ON messages(conversation_id)`,

      `CREATE INDEX IF NOT EXISTS idx_messages_created
        ON messages(created_at)`,

      `CREATE INDEX IF NOT EXISTS idx_messages_seq
        ON messages(conversation_id, sequence_number)`,

      `CREATE TABLE IF NOT EXISTS db_version (
        version INTEGER PRIMARY KEY NOT NULL
      )`,
    ]
  },
  {
    version: 2,
    name: 'fts5_search',
    up: [
      // FTS5 virtual table for full-text search across messages
      // content= makes it a "content table" that mirrors messages
      `CREATE VIRTUAL TABLE IF NOT EXISTS messages_fts USING fts5(
        content,
        conversation_id UNINDEXED,
        message_id UNINDEXED,
        content='messages',
        content_rowid='rowid',
        tokenize='unicode61 remove_diacritics 2'
      )`,

      // Triggers to keep FTS in sync
      `CREATE TRIGGER IF NOT EXISTS messages_fts_insert
        AFTER INSERT ON messages BEGIN
          INSERT INTO messages_fts(rowid, content, conversation_id, message_id)
          VALUES (new.rowid, new.content, new.conversation_id, new.id);
        END`,

      `CREATE TRIGGER IF NOT EXISTS messages_fts_delete
        AFTER DELETE ON messages BEGIN
          INSERT INTO messages_fts(messages_fts, rowid, content, conversation_id, message_id)
          VALUES ('delete', old.rowid, old.content, old.conversation_id, old.id);
        END`,

      `CREATE TRIGGER IF NOT EXISTS messages_fts_update
        AFTER UPDATE ON messages BEGIN
          INSERT INTO messages_fts(messages_fts, rowid, content, conversation_id, message_id)
          VALUES ('delete', old.rowid, old.content, old.conversation_id, old.id);
          INSERT INTO messages_fts(rowid, content, conversation_id, message_id)
          VALUES (new.rowid, new.content, new.conversation_id, new.id);
        END`,
    ]
  }
]
