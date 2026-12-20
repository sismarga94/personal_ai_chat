// Chat Service
// Main orchestrator: ties together conversation, history, context retrieval, and AI.
// All chat interactions flow through this service.

import { conversationService, ConversationLimitError } from './ConversationService'
import { historyService } from './HistoryService'
import { contextRetrievalService } from './ContextRetrievalService'
import { getGeminiProvider } from '../../infrastructure/ai/GeminiProvider'
import type { Message, Conversation, GeminiRequest } from '../../types'

export { ConversationLimitError }

export class ChatService {
  // ─── Conversation Management ────────────────────────────────────────────────

  async getConversations() {
    return conversationService.getAll()
  }

  async getConversationCount(): Promise<number> {
    return conversationService.getCount()
  }

  /**
   * Creates a new conversation.
   * Throws ConversationLimitError if 3 conversations already exist.
   */
  async createConversation(): Promise<Conversation> {
    return conversationService.create()
  }

  async deleteConversation(id: string): Promise<void> {
    return conversationService.delete(id)
  }

  // ─── Message Management ─────────────────────────────────────────────────────

  async getMessages(conversationId: string): Promise<Message[]> {
    return historyService.getMessages(conversationId)
  }

  // ─── Send Message ───────────────────────────────────────────────────────────

  /**
   * Sends a user message and gets an AI response.
   * Saves both messages to SQLite.
   *
   * @param conversationId - The active conversation
   * @param content - User message text
   * @param apiKey - Gemini API key (from runtimeConfig, passed by store/component)
   * @param modelId - Gemini model ID
   * @param onChunk - Called for each streamed text chunk
   * @param onUserMessageSaved - Called immediately after user message is persisted
   * @returns The final AI Message entity
   */
  async sendMessage(
    conversationId: string,
    content: string,
    apiKey: string,
    modelId: string,
    onChunk?: (text: string) => void,
    onUserMessageSaved?: (msg: Message) => void
  ): Promise<Message> {
    // 1. Save user message immediately (persist-first)
    const userMessage = await historyService.saveMessage({
      conversationId,
      role: 'user',
      content,
    })
    onUserMessageSaved?.(userMessage)

    // 2. Update conversation title on first message
    const messages = await historyService.getMessages(conversationId)
    if (messages.length === 1) {
      const title = conversationService.deriveTitleFromMessage(content)
      await conversationService.updateTitle(conversationId, title)
    }

    // 3. Build context (recent history + historical retrieval)
    const { recentMessages, historicalContext } = await contextRetrievalService.buildContext(
      conversationId,
      content
    )

    // recentMessages includes the just-saved user message.
    // Pass all prior messages as history; the current user message goes separately.
    const historyForGemini = recentMessages.slice(0, -1)

    const request: GeminiRequest = {
      systemInstruction: '', // uses default from GeminiProvider
      history: historyForGemini,
      userMessage: content,
      contextInjection: historicalContext ?? undefined,
    }

    // 4. Call Gemini — streaming if onChunk is provided
    const provider = getGeminiProvider({ apiKey, modelId })
    let aiContent = ''

    if (onChunk) {
      await new Promise<void>((resolve, reject) => {
        provider.sendMessageStream(
          request,
          (chunk) => {
            aiContent += chunk
            onChunk(chunk)
          },
          (fullText) => {
            aiContent = fullText
            resolve()
          },
          (err) => reject(err)
        )
      })
    } else {
      const response = await provider.sendMessage(request)
      aiContent = response.content
    }

    // 5. Save AI response to SQLite
    const aiMessage = await historyService.saveMessage({
      conversationId,
      role: 'model',
      content: aiContent,
    })

    // 6. Touch conversation updated_at
    await conversationService.touchUpdatedAt(conversationId)

    return aiMessage
  }
}

export const chatService = new ChatService()
