// Core domain entities

export interface Conversation {
  id: string
  title: string
  summary: string | null
  createdAt: number
  updatedAt: number
}

export interface Message {
  id: string
  conversationId: string
  role: 'user' | 'model'
  content: string
  sequenceNumber: number
  createdAt: number
}

export type MessageRole = 'user' | 'model'

export interface ConversationWithLastMessage extends Conversation {
  lastMessage?: string
  messageCount: number
}
