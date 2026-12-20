// Message Repository
// Implements CRUD and search for the messages table.

import { databaseService } from '../database/sqlite/DatabaseService'
import type { Message, SearchResult } from '../../../types'

interface MessageRow {
  id: string
  conversation_id: string
  role: 'user' | 'model'
  content: string
  sequence_number: number
  created_at: number
}

function rowToMessage(row: MessageRow): Message {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    role: row.role,
    content: row.content,
    sequenceNumber: row.sequence_number,
    createdAt: row.created_at,
  }
}

export class MessageRepository {
  async findByConversationId(conversationId: string): Promise<Message[]> {
    const rows = await databaseService.query<MessageRow>(
      `SELECT * FROM messages
       WHERE conversation_id = ?
       ORDER BY sequence_number ASC`,
      [conversationId]
    )
    return rows.map(rowToMessage)
  }

  async findRecentByConversationId(
    conversationId: string,
    limit: number
  ): Promise<Message[]> {
    const rows = await databaseService.query<MessageRow>(
      `SELECT * FROM (
         SELECT * FROM messages
         WHERE conversation_id = ?
         ORDER BY sequence_number DESC
         LIMIT ?
       ) ORDER BY sequence_number ASC`,
      [conversationId, limit]
    )
    return rows.map(rowToMessage)
  }

  async getNextSequenceNumber(conversationId: string): Promise<number> {
    const rows = await databaseService.query<{ max_seq: number | null }>(
      `SELECT MAX(sequence_number) as max_seq FROM messages WHERE conversation_id = ?`,
      [conversationId]
    )
    return (rows[0]?.max_seq ?? -1) + 1
  }

  async create(message: Message): Promise<void> {
    await databaseService.execute(
      `INSERT INTO messages (id, conversation_id, role, content, sequence_number, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        message.id,
        message.conversationId,
        message.role,
        message.content,
        message.sequenceNumber,
        message.createdAt,
      ]
    )
  }

  async getContextAround(
    messageId: string,
    conversationId: string,
    windowSize: number = 3
  ): Promise<{ before: Message[]; after: Message[] }> {
    // Find the target message's sequence number
    const target = await databaseService.query<{ sequence_number: number }>(
      'SELECT sequence_number FROM messages WHERE id = ?',
      [messageId]
    )
    if (!target.length) return { before: [], after: [] }

    const seq = target[0].sequence_number

    const before = await databaseService.query<MessageRow>(
      `SELECT * FROM messages
       WHERE conversation_id = ? AND sequence_number < ?
       ORDER BY sequence_number DESC LIMIT ?`,
      [conversationId, seq, windowSize]
    )

    const after = await databaseService.query<MessageRow>(
      `SELECT * FROM messages
       WHERE conversation_id = ? AND sequence_number > ?
       ORDER BY sequence_number ASC LIMIT ?`,
      [conversationId, seq, windowSize]
    )

    return {
      before: before.map(rowToMessage).reverse(),
      after: after.map(rowToMessage),
    }
  }

  /**
   * Full-text search using FTS5 (with SQLite LIKE fallback).
   * Searches across all conversations.
   */
  async search(
    query: string,
    limit: number = 10
  ): Promise<Array<{ messageId: string; conversationId: string; snippet: string }>> {
    // Try FTS5 first
    try {
      const rows = await databaseService.query<{
        message_id: string
        conversation_id: string
        content: string
      }>(
        `SELECT message_id, conversation_id, content
         FROM messages_fts
         WHERE messages_fts MATCH ?
         ORDER BY rank
         LIMIT ?`,
        [query, limit]
      )
      return rows.map(r => ({
        messageId: r.message_id,
        conversationId: r.conversation_id,
        snippet: r.content.slice(0, 200),
      }))
    } catch {
      // FTS5 not available — fallback to LIKE search
      const likeQuery = `%${query}%`
      const rows = await databaseService.query<MessageRow>(
        `SELECT * FROM messages
         WHERE content LIKE ?
         ORDER BY created_at DESC
         LIMIT ?`,
        [likeQuery, limit]
      )
      return rows.map(r => ({
        messageId: r.id,
        conversationId: r.conversation_id,
        snippet: r.content.slice(0, 200),
      }))
    }
  }

  async findById(id: string): Promise<Message | null> {
    const rows = await databaseService.query<MessageRow>(
      'SELECT * FROM messages WHERE id = ?',
      [id]
    )
    return rows.length > 0 ? rowToMessage(rows[0]) : null
  }

  async deleteByConversationId(conversationId: string): Promise<void> {
    await databaseService.execute(
      'DELETE FROM messages WHERE conversation_id = ?',
      [conversationId]
    )
  }
}

export const messageRepository = new MessageRepository()
