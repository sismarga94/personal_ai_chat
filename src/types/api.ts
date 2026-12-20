// Application-level types

import type { Message } from './entities'

export interface SendMessageRequest {
  conversationId: string
  content: string
}

export interface SendMessageResult {
  userMessage: Message
  aiMessage: Message
}

export interface GeminiMessage {
  role: 'user' | 'model'
  parts: Array<{ text: string }>
}

export interface GeminiRequest {
  systemInstruction: string
  history: GeminiMessage[]
  userMessage: string
  contextInjection?: string
}

export interface GeminiResponse {
  content: string
  finishReason?: string
}

export interface GeminiStreamChunk {
  text: string
  done: boolean
}

export interface SearchResult {
  message: Message
  conversationTitle: string
  contextBefore: Message[]
  contextAfter: Message[]
}

export interface BuildContextResult {
  recentMessages: GeminiMessage[]
  historicalContext: string | null
}

export interface ConversationLimitError {
  code: 'CONVERSATION_LIMIT_REACHED'
  message: string
  currentCount: number
  maxCount: number
}

export interface AppError {
  code: string
  message: string
  details?: unknown
}

export type ChatStatus = 'idle' | 'sending' | 'streaming' | 'error'

export interface UIMessage extends Message {
  isStreaming?: boolean
  error?: string
}
