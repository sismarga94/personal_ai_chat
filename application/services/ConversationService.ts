// Conversation Service
// Manages conversation lifecycle: create, list, delete.
// Enforces the 3-conversation maximum.

import { v4 as uuidv4 } from 'uuid'
import { conversationRepository } from '../../infrastructure/repositories/ConversationRepository'
import type { Conversation, ConversationWithLastMessage } from '../../types'

export const MAX_CONVERSATIONS = 3

export class ConversationLimitError extends Error {
  readonly code = 'CONVERSATION_LIMIT_REACHED' as const
  readonly currentCount: number
  readonly maxCount: number

  constructor(currentCount: number) {
    super(`Maximum ${MAX_CONVERSATIONS} conversations allowed. Please delete one before creating a new conversation.`)
    this.name = 'ConversationLimitError'
    this.currentCount = currentCount
    this.maxCount = MAX_CONVERSATIONS
  }
}

export class ConversationService {
  async getAll(): Promise<ConversationWithLastMessage[]> {
    return conversationRepository.findAll()
  }

  async getById(id: string): Promise<Conversation | null> {
    return conversationRepository.findById(id)
  }

  async getCount(): Promise<number> {
    return conversationRepository.count()
  }

  /**
   * Creates a new conversation.
   * Throws ConversationLimitError if the max (3) is already reached.
   */
  async create(initialTitle?: string): Promise<Conversation> {
    const count = await conversationRepository.count()
    if (count >= MAX_CONVERSATIONS) {
      throw new ConversationLimitError(count)
    }

    const now = Date.now()
    const conversation: Conversation = {
      id: uuidv4(),
      title: initialTitle ?? 'New Conversation',
      summary: null,
      createdAt: now,
      updatedAt: now,
    }

    await conversationRepository.create(conversation)
    return conversation
  }

  /**
   * Derives a title from the first user message.
   * Uses first ~6 words, capped at 50 chars.
   * No AI request needed.
   */
  deriveTitleFromMessage(content: string): string {
    const cleaned = content.trim().replace(/\s+/g, ' ')
    const words = cleaned.split(' ').slice(0, 6).join(' ')
    return words.length > 50 ? words.slice(0, 47) + '...' : words
  }

  async updateTitle(id: string, title: string): Promise<void> {
    await conversationRepository.updateTitle(id, title, Date.now())
  }

  async updateSummary(id: string, summary: string): Promise<void> {
    await conversationRepository.updateSummary(id, summary, Date.now())
  }

  async touchUpdatedAt(id: string): Promise<void> {
    await conversationRepository.updateTimestamp(id, Date.now())
  }

  async delete(id: string): Promise<void> {
    await conversationRepository.delete(id)
  }
}

export const conversationService = new ConversationService()
