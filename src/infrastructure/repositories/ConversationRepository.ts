// Conversation Repository
// Implements CRUD for the conversations table.

import { databaseService } from '../database/sqlite/DatabaseService'
import type { Conversation, ConversationWithLastMessage } from '../../../types'

interface ConversationRow {
  id: string
  title: string
  summary: string | null
  created_at: number
  updated_at: number
}

function rowToConversation(row: ConversationRow): Conversation {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export class ConversationRepository {
  async findAll(): Promise<ConversationWithLastMessage[]> {
    const rows = await databaseService.query<
      ConversationRow & { last_message: string | null; message_count: number }
    >(`
      SELECT
        c.*,
        (SELECT content FROM messages
          WHERE conversation_id = c.id
          ORDER BY sequence_number DESC LIMIT 1) as last_message,
        (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id) as message_count
      FROM conversations c
      ORDER BY c.updated_at DESC
    `)

    return rows.map(row => ({
      ...rowToConversation(row),
      lastMessage: row.last_message ?? undefined,
      messageCount: row.message_count,
    }))
  }

  async findById(id: string): Promise<Conversation | null> {
    const rows = await databaseService.query<ConversationRow>(
      'SELECT * FROM conversations WHERE id = ?',
      [id]
    )
    return rows.length > 0 ? rowToConversation(rows[0]) : null
  }

  async count(): Promise<number> {
    const rows = await databaseService.query<{ cnt: number }>(
      'SELECT COUNT(*) as cnt FROM conversations'
    )
    return rows[0]?.cnt ?? 0
  }

  async create(conversation: Conversation): Promise<void> {
    await databaseService.execute(
      `INSERT INTO conversations (id, title, summary, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
      [
        conversation.id,
        conversation.title,
        conversation.summary,
        conversation.createdAt,
        conversation.updatedAt,
      ]
    )
  }

  async updateTitle(id: string, title: string, updatedAt: number): Promise<void> {
    await databaseService.execute(
      'UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?',
      [title, updatedAt, id]
    )
  }

  async updateSummary(id: string, summary: string, updatedAt: number): Promise<void> {
    await databaseService.execute(
      'UPDATE conversations SET summary = ?, updated_at = ? WHERE id = ?',
      [summary, updatedAt, id]
    )
  }

  async updateTimestamp(id: string, updatedAt: number): Promise<void> {
    await databaseService.execute(
      'UPDATE conversations SET updated_at = ? WHERE id = ?',
      [updatedAt, id]
    )
  }

  async delete(id: string): Promise<void> {
    // Messages are deleted via CASCADE
    await databaseService.execute(
      'DELETE FROM conversations WHERE id = ?',
      [id]
    )
  }
}

export const conversationRepository = new ConversationRepository()
