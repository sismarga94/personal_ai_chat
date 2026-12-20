// Pinia Chat Store
// Reactive state for the entire chat UI.
// All mutations go through actions — components never call services directly.

import { defineStore } from 'pinia'
import { chatService, ConversationLimitError } from '../application/services/ChatService'
import { databaseService } from '../infrastructure/database/sqlite/DatabaseService'
import type { ConversationWithLastMessage, UIMessage, ChatStatus } from '../types'

interface ChatState {
  conversations: ConversationWithLastMessage[]
  activeConversationId: string | null
  messages: UIMessage[]
  status: ChatStatus
  streamingText: string
  error: string | null
  limitError: boolean
  dbReady: boolean
}

export const useChatStore = defineStore('chat', {
  state: (): ChatState => ({
    conversations: [],
    activeConversationId: null,
    messages: [],
    status: 'idle',
    streamingText: '',
    error: null,
    limitError: false,
    dbReady: false,
  }),

  getters: {
    activeConversation(state): ConversationWithLastMessage | null {
      return state.conversations.find(c => c.id === state.activeConversationId) ?? null
    },
    canCreateConversation(state): boolean {
      return state.conversations.length < 3
    },
    isSending(state): boolean {
      return state.status === 'sending' || state.status === 'streaming'
    },
  },

  actions: {
    // ─── Init ──────────────────────────────────────────────────────────────────
    async initDatabase() {
      if (this.dbReady) return
      await databaseService.init()
      this.dbReady = true
    },

    async loadConversations() {
      await this.initDatabase()
      this.conversations = await chatService.getConversations()
    },

    // ─── Conversation ─────────────────────────────────────────────────────────
    async selectConversation(id: string) {
      this.activeConversationId = id
      this.messages = []
      this.error = null
      this.streamingText = ''
      this.status = 'idle'

      const msgs = await chatService.getMessages(id)
      this.messages = msgs.map(m => ({ ...m }))
    },

    async createNewConversation() {
      this.limitError = false
      this.error = null
      try {
        const conv = await chatService.createConversation()
        await this.loadConversations()
        await this.selectConversation(conv.id)
      } catch (err) {
        if (err instanceof ConversationLimitError) {
          this.limitError = true
        } else {
          this.error = err instanceof Error ? err.message : 'Failed to create conversation'
        }
      }
    },

    async deleteConversation(id: string) {
      await chatService.deleteConversation(id)
      if (this.activeConversationId === id) {
        this.activeConversationId = null
        this.messages = []
      }
      await this.loadConversations()
      this.limitError = false
    },

    dismissLimitError() {
      this.limitError = false
    },

    // ─── Messaging ────────────────────────────────────────────────────────────
    async sendMessage(content: string) {
      if (!this.activeConversationId) return
      if (this.isSending) return
      if (!content.trim()) return

      this.error = null
      this.status = 'sending'
      this.streamingText = ''

      // Optimistically add user message to UI immediately
      const tempUserMsg: UIMessage = {
        id: `temp-user-${Date.now()}`,
        conversationId: this.activeConversationId,
        role: 'user',
        content: content.trim(),
        sequenceNumber: -1,
        createdAt: Date.now(),
      }
      this.messages.push(tempUserMsg)

      // Placeholder for streaming AI response
      const tempAiMsg: UIMessage = {
        id: `temp-ai-${Date.now()}`,
        conversationId: this.activeConversationId,
        role: 'model',
        content: '',
        sequenceNumber: -1,
        createdAt: Date.now(),
        isStreaming: true,
      }
      this.messages.push(tempAiMsg)

      try {
        const convId = this.activeConversationId

        const config = useRuntimeConfig()
        const apiKey = config.public.geminiApiKey as string
        const modelId = (config.public.geminiModel as string) || 'gemini-4-hydrogen'

        const aiMessage = await chatService.sendMessage(
          convId,
          content.trim(),
          apiKey,
          modelId,
          // onChunk — update streaming placeholder
          (chunk: string) => {
            this.status = 'streaming'
            this.streamingText += chunk
            const idx = this.messages.findIndex(m => m.id === tempAiMsg.id)
            if (idx !== -1) {
              this.messages[idx] = { ...this.messages[idx], content: this.streamingText }
            }
          },
          // onUserMessageSaved — replace temp user msg with persisted one
          (savedUserMsg) => {
            const idx = this.messages.findIndex(m => m.id === tempUserMsg.id)
            if (idx !== -1) {
              this.messages[idx] = { ...savedUserMsg }
            }
          }
        )

        // Replace temp AI message with persisted one
        const aiIdx = this.messages.findIndex(m => m.id === tempAiMsg.id)
        if (aiIdx !== -1) {
          this.messages[aiIdx] = { ...aiMessage, isStreaming: false }
        }

        this.streamingText = ''
        this.status = 'idle'
        await this.loadConversations()

      } catch (err) {
        // On error: remove temp AI placeholder, keep user message in UI
        this.messages = this.messages.filter(m => m.id !== tempAiMsg.id)
        this.error = err instanceof Error ? err.message : 'Failed to get AI response'
        this.status = 'error'
      }
    },

    clearError() {
      this.error = null
      this.status = 'idle'
    },
  }
})
