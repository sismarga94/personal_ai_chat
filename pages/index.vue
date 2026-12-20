<template>
  <NuxtLayout>
    <div class="app">
      <!-- Sidebar overlay for mobile -->
      <div
        v-if="sidebarOpen"
        class="app__overlay"
        @click="sidebarOpen = false"
      />

      <!-- Conversation Sidebar -->
      <ConversationList
        :conversations="store.conversations"
        :active-id="store.activeConversationId"
        :can-create="store.canCreateConversation"
        :is-open="sidebarOpen"
        @new-conversation="handleNewConversation"
        @select="handleSelectConversation"
        @delete="handleDeleteConversation"
      />

      <!-- Main Chat Area -->
      <div class="app__main">
        <!-- Header -->
        <ChatHeader
          :model="modelName"
          :show-menu-toggle="true"
          @toggle-sidebar="sidebarOpen = !sidebarOpen"
        />

        <!-- Messages -->
        <div ref="messagesContainerRef" class="app__messages">
          <!-- Empty state -->
          <div
            v-if="!store.activeConversationId"
            class="app__empty"
          >
            <div class="app__empty-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
            </div>
            <h2>Start a new conversation with Gemini</h2>
            <p>Your personal AI assistant powered by Gemini 4 Hydrogen</p>
            <button
              class="app__empty-cta"
              :disabled="!store.canCreateConversation"
              @click="handleNewConversation"
            >
              New Conversation
            </button>
          </div>

          <!-- Messages list -->
          <template v-else>
            <div
              v-if="store.messages.length === 0 && !store.isSending"
              class="app__conv-empty"
            >
              <p>Send a message to start the conversation.</p>
            </div>

            <ChatMessage
              v-for="msg in store.messages"
              :key="msg.id"
              :message="msg"
            />

            <ChatLoading
              v-if="store.status === 'sending'"
            />
          </template>
        </div>

        <!-- Error banner -->
        <div v-if="store.error" class="app__error-banner">
          <span>{{ store.error }}</span>
          <button @click="store.clearError()">✕</button>
        </div>

        <!-- Input -->
        <ChatInput
          v-if="store.activeConversationId"
          :disabled="store.isSending"
          @send="handleSendMessage"
        />
      </div>

      <!-- Limit Modal -->
      <Teleport to="body">
        <div v-if="store.limitError" class="limit-modal-backdrop" @click.self="store.dismissLimitError()">
          <div class="limit-modal">
            <div class="limit-modal__icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
            </div>
            <h3>Conversation limit reached</h3>
            <p>You can have a maximum of <strong>3 conversations</strong>. Delete one of your existing conversations to create a new one.</p>
            <div class="limit-modal__actions">
              <button class="limit-modal__btn limit-modal__btn--secondary" @click="store.dismissLimitError()">
                Go back
              </button>
            </div>
          </div>
        </div>
      </Teleport>

      <!-- Delete Confirm Modal -->
      <Teleport to="body">
        <div v-if="deleteTarget" class="limit-modal-backdrop" @click.self="deleteTarget = null">
          <div class="limit-modal">
            <h3>Delete conversation?</h3>
            <p>This will permanently delete <strong>"{{ deleteTargetTitle }}"</strong> and all its messages. This cannot be undone.</p>
            <div class="limit-modal__actions">
              <button class="limit-modal__btn limit-modal__btn--secondary" @click="deleteTarget = null">
                Cancel
              </button>
              <button class="limit-modal__btn limit-modal__btn--danger" @click="confirmDelete">
                Delete
              </button>
            </div>
          </div>
        </div>
      </Teleport>
    </div>
  </NuxtLayout>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, onMounted, computed } from 'vue'
import { useChatStore } from '~/stores/chat'

const store = useChatStore()
const sidebarOpen = ref(false)
const messagesContainerRef = ref<HTMLElement | null>(null)
const deleteTarget = ref<string | null>(null)

const config = useRuntimeConfig()
const modelName = computed(() => config.public.geminiModel as string || 'gemini-4-hydrogen')

const deleteTargetTitle = computed(() => {
  if (!deleteTarget.value) return ''
  return store.conversations.find(c => c.id === deleteTarget.value)?.title ?? ''
})

onMounted(async () => {
  await store.loadConversations()
  // Auto-select the most recent conversation if any
  if (store.conversations.length > 0 && !store.activeConversationId) {
    await store.selectConversation(store.conversations[0].id)
  }
})

// Auto-scroll to bottom when messages change
watch(
  () => store.messages.length,
  async () => {
    await nextTick()
    scrollToBottom()
  }
)

// Also scroll when streaming content changes
watch(
  () => store.streamingText,
  async () => {
    await nextTick()
    scrollToBottom()
  }
)

function scrollToBottom() {
  if (!messagesContainerRef.value) return
  messagesContainerRef.value.scrollTop = messagesContainerRef.value.scrollHeight
}

async function handleNewConversation() {
  await store.createNewConversation()
  sidebarOpen.value = false
}

async function handleSelectConversation(id: string) {
  await store.selectConversation(id)
  sidebarOpen.value = false
}

function handleDeleteConversation(id: string) {
  deleteTarget.value = id
}

async function confirmDelete() {
  if (!deleteTarget.value) return
  await store.deleteConversation(deleteTarget.value)
  deleteTarget.value = null
}

async function handleSendMessage(content: string) {
  await store.sendMessage(content)
}
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.app {
  display: flex;
  width: 100%;
  height: 100dvh;
  position: relative;

  &__overlay {
    display: none;

    @media (max-width: 600px) {
      display: block;
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.5);
      z-index: 90;
    }
  }

  &__main {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    height: 100%;
    overflow: hidden;
  }

  &__messages {
    flex: 1;
    overflow-y: auto;
    padding: $spacing-md 0;
    display: flex;
    flex-direction: column;
    scroll-behavior: smooth;
  }

  &__empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: $spacing-md;
    padding: $spacing-xl;
    text-align: center;
    color: $color-text-muted;

    h2 {
      font-size: $font-size-lg;
      font-weight: 600;
      color: $color-text;
    }

    p {
      font-size: $font-size-sm;
      color: $color-text-muted;
      max-width: 320px;
    }
  }

  &__empty-icon {
    color: $color-text-dim;
    margin-bottom: $spacing-sm;
  }

  &__empty-cta {
    margin-top: $spacing-sm;
    padding: $spacing-sm $spacing-lg;
    background: $color-accent;
    color: #fff;
    border: none;
    border-radius: $radius-md;
    font-size: $font-size-base;
    font-family: $font-family;
    cursor: pointer;
    transition: background $transition-fast;

    &:hover:not(:disabled) { background: $color-accent-hover; }
    &:disabled { opacity: 0.4; cursor: not-allowed; }
  }

  &__conv-empty {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    color: $color-text-dim;
    font-size: $font-size-sm;
  }

  &__error-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: $spacing-sm $spacing-md;
    background: rgba($color-error, 0.1);
    border-top: 1px solid rgba($color-error, 0.3);
    color: $color-error;
    font-size: $font-size-sm;
    flex-shrink: 0;

    button {
      background: none;
      border: none;
      color: $color-error;
      cursor: pointer;
      font-size: $font-size-base;
      padding: 0 $spacing-xs;
    }
  }
}

// Modals
.limit-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: $spacing-md;
}

.limit-modal {
  background: $color-surface;
  border: 1px solid $color-border;
  border-radius: $radius-lg;
  padding: $spacing-xl;
  max-width: 400px;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: $spacing-md;

  &__icon {
    color: $color-warning;
    display: flex;
    justify-content: center;
  }

  h3 {
    font-size: $font-size-lg;
    font-weight: 600;
    color: $color-text;
    text-align: center;
  }

  p {
    font-size: $font-size-sm;
    color: $color-text-muted;
    text-align: center;
    line-height: 1.6;

    strong { color: $color-text; }
  }

  &__actions {
    display: flex;
    gap: $spacing-sm;
    justify-content: center;
    margin-top: $spacing-sm;
  }

  &__btn {
    padding: $spacing-sm $spacing-lg;
    border-radius: $radius-md;
    border: 1px solid $color-border;
    font-size: $font-size-sm;
    font-family: $font-family;
    cursor: pointer;
    transition: background $transition-fast, color $transition-fast;

    &--secondary {
      background: $color-surface-2;
      color: $color-text;
      &:hover { background: $color-border; }
    }

    &--danger {
      background: rgba($color-error, 0.15);
      color: $color-error;
      border-color: rgba($color-error, 0.3);
      &:hover { background: rgba($color-error, 0.25); }
    }
  }
}
</style>
