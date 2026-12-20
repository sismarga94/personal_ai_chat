// History Service
// Manages message persistence and retrieval.

import { v4 as uuidv4 } from 'uuid'
import { messageRepository } from '../../infrastructure/repositories/MessageRepository'
import type { Message } from '../../types'

export class HistoryService {
  async getMessages(conversationId: string): Promise<Message[]> {
    return messageRepository.findByConversationId(conversationId)
  }

  async getRecentMessages(conversationId: string, limit = 20): Promise<Message[]> {
    return messageRepository.findRecentByConversationId(conversationId, limit)
  }

  async saveMessage(params: {
    conversationId: string
    role: 'user' | 'model'
    content: string
  }): Promise<Message> {
    const sequenceNumber = await messageRepository.getNextSequenceNumber(params.conversationId)
    const message: Message = {
      id: uuidv4(),
      conversationId: params.conversationId,
      role: params.role,
      content: params.content,
      sequenceNumber,
      createdAt: Date.now(),
    }
    await messageRepository.create(message)
    return message
  }

  async saveBothMessages(
    userMessage: Omit<Message, 'id' | 'sequenceNumber' | 'createdAt'>,
    aiMessage: Omit<Message, 'id' | 'sequenceNumber' | 'createdAt'>
  ): Promise<{ user: Message; ai: Message }> {
    const userSeq = await messageRepository.getNextSequenceNumber(userMessage.conversationId)
    const now = Date.now()

    const user: Message = {
      id: uuidv4(),
      sequenceNumber: userSeq,
      createdAt: now,
      ...userMessage,
    }

    const ai: Message = {
      id: uuidv4(),
      sequenceNumber: userSeq + 1,
      createdAt: now + 1,
      ...aiMessage,
    }

    await messageRepository.create(user)
    await messageRepository.create(ai)
    return { user, ai }
  }
}

export const historyService = new HistoryService()
