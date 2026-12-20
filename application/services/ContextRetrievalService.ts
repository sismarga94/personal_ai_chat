// Context Retrieval Service
// Builds the context payload sent to Gemini on each request.
// Combines: recent conversation messages + relevant historical search results.

import { messageRepository } from '../../infrastructure/repositories/MessageRepository'
import { conversationRepository } from '../../infrastructure/repositories/ConversationRepository'
import type { Message, GeminiMessage, BuildContextResult } from '../../types'

// Patterns that suggest the user is asking about previous conversation history
const HISTORY_QUERY_PATTERNS = [
  /pernah (kita|saya|aku) (bahas|diskusi|bicara|cerita|bicarakan|bahas)/i,
  /sebelumnya/i,
  /kemarin/i,
  /waktu itu/i,
  /dulu (kita|saya|aku)/i,
  /ingat (apa|tentang|pembicaraan)/i,
  /apa (yang|yg) (kita|saya|aku) (bahas|diskusi|cerita)/i,
  /kesimpulan dari diskusi/i,
  /apa (yang|yg) (pernah)/i,
  /percakapan (sebelum|lama|lalu)/i,
  /history/i,
  /recall/i,
  /remember (what|when|that)/i,
  /what (did|have) (we|i|you) (discuss|talk|mention|say)/i,
  /from (our|my) previous/i,
  /from (the|our) last/i,
  /earlier (you|we|i)/i,
  /you (mentioned|said|told)/i,
  /project .{0,30} (discuss|mention|say|talk)/i,
]

const RECENT_MESSAGE_LIMIT = 20
const HISTORY_SEARCH_LIMIT = 8
const CONTEXT_WINDOW_SIZE = 2 // messages before/after each search hit

export class ContextRetrievalService {
  /**
   * Builds the full context for a Gemini request.
   * Returns:
   *   - recentMessages: last N messages of the current conversation (as Gemini history)
   *   - historicalContext: formatted string of relevant history from other/all conversations
   */
  async buildContext(
    currentConversationId: string,
    userMessage: string
  ): Promise<BuildContextResult> {
    // 1. Get recent messages for the current conversation (multi-turn history)
    const recent = await messageRepository.findRecentByConversationId(
      currentConversationId,
      RECENT_MESSAGE_LIMIT
    )
    const recentMessages = this._messagesToGemini(recent)

    // 2. Determine if we need historical context
    const needsHistory = this._isHistoryQuery(userMessage)
    if (!needsHistory) {
      return { recentMessages, historicalContext: null }
    }

    // 3. Extract search terms from the user message
    const searchTerms = this._extractSearchTerms(userMessage)
    if (!searchTerms.length) {
      return { recentMessages, historicalContext: null }
    }

    // 4. Search across all conversations
    const historicalContext = await this._fetchHistoricalContext(
      currentConversationId,
      searchTerms
    )

    return { recentMessages, historicalContext }
  }

  private _isHistoryQuery(message: string): boolean {
    return HISTORY_QUERY_PATTERNS.some(pattern => pattern.test(message))
  }

  /**
   * Extracts meaningful search terms from the user message.
   * Strips common question words and pronouns.
   */
  private _extractSearchTerms(message: string): string[] {
    const stopWords = new Set([
      'apa', 'yang', 'tentang', 'pernah', 'kita', 'saya', 'aku', 'bahas',
      'diskusi', 'bicara', 'cerita', 'kemarin', 'dulu', 'sebelumnya', 'dari',
      'untuk', 'dengan', 'dan', 'atau', 'di', 'ke', 'waktu', 'itu', 'ingat',
      'the', 'a', 'an', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'and',
      'or', 'is', 'are', 'was', 'were', 'what', 'when', 'where', 'how',
      'did', 'have', 'we', 'i', 'you', 'discuss', 'talk', 'said', 'mention',
      'remember', 'recall',
    ])

    const words = message
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !stopWords.has(w))

    // Deduplicate and return at most 5 search terms
    return [...new Set(words)].slice(0, 5)
  }

  /**
   * Searches all conversations for relevant messages and formats them
   * as a readable historical context block.
   */
  private async _fetchHistoricalContext(
    _currentConversationId: string,
    searchTerms: string[]
  ): Promise<string | null> {
    const allConversations = await conversationRepository.findAll()
    const contextBlocks: string[] = []
    const seenBlocks = new Set<string>()

    for (const term of searchTerms) {
      const hits = await messageRepository.search(term, HISTORY_SEARCH_LIMIT)

      for (const hit of hits) {
        const conversation = allConversations.find(c => c.id === hit.conversationId)
        if (!conversation) continue

        const { before, after } = await messageRepository.getContextAround(
          hit.messageId,
          hit.conversationId,
          CONTEXT_WINDOW_SIZE
        )

        const targetMsg = await messageRepository.findById(hit.messageId)
        if (!targetMsg) continue

        const allMsgs = [...before, targetMsg, ...after]
          .sort((a, b) => a.sequenceNumber - b.sequenceNumber)

        const formattedDate = new Date(conversation.updatedAt).toLocaleDateString('en-US', {
          year: 'numeric', month: 'short', day: 'numeric',
        })

        const msgLines = allMsgs
          .map(m => `  [${m.role === 'user' ? 'User' : 'AI'}]: ${m.content}`)
          .join('\n')

        const blockKey = `${conversation.id}:${targetMsg.id}`
        if (!seenBlocks.has(blockKey)) {
          seenBlocks.add(blockKey)
          contextBlocks.push(
            `From conversation "${conversation.title}" (${formattedDate}):\n${msgLines}`
          )
        }
      }
    }

    if (!contextBlocks.length) return null

    return `Relevant passages from previous conversations:\n\n${contextBlocks.slice(0, 5).join('\n\n---\n\n')}`
  }

  private _messagesToGemini(messages: Message[]): GeminiMessage[] {
    return messages.map(m => ({
      role: m.role,
      parts: [{ text: m.content }],
    }))
  }
}

export const contextRetrievalService = new ContextRetrievalService()
