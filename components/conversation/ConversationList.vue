<template>
  <aside class="conv-list" :class="{ 'conv-list--open': isOpen }">
    <div class="conv-list__header">
      <h2 class="conv-list__heading">Conversations</h2>
      <span class="conv-list__count">{{ conversations.length }}/3</span>
    </div>

    <button
      class="conv-list__new-btn"
      :disabled="!canCreate"
      @click="$emit('new-conversation')"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
        <line x1="12" y1="5" x2="12" y2="19"/>
        <line x1="5" y1="12" x2="19" y2="12"/>
      </svg>
      New Chat
    </button>

    <!-- Limit warning -->
    <div v-if="!canCreate" class="conv-list__limit-warning">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      Max 3 conversations reached. Delete one to continue.
    </div>

    <div class="conv-list__items">
      <template v-if="conversations.length > 0">
        <ConversationItem
          v-for="conv in conversations"
          :key="conv.id"
          :conversation="conv"
          :is-active="conv.id === activeId"
          @select="$emit('select', $event)"
          @delete="$emit('delete', $event)"
        />
      </template>
      <div v-else class="conv-list__empty">
        <p>No conversations yet.</p>
        <p>Start a new chat with Gemini.</p>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import type { ConversationWithLastMessage } from '~/types'

defineProps<{
  conversations: ConversationWithLastMessage[]
  activeId: string | null
  canCreate: boolean
  isOpen?: boolean
}>()

defineEmits<{
  'new-conversation': []
  select: [id: string]
  delete: [id: string]
}>()
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.conv-list {
  width: $sidebar-width;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: $color-surface;
  border-right: 1px solid $color-border;
  height: 100%;
  overflow: hidden;

  // Mobile: hidden by default, shown when open
  @media (max-width: 600px) {
    position: absolute;
    top: 0;
    left: 0;
    height: 100%;
    z-index: 100;
    transform: translateX(-100%);
    transition: transform $transition-normal;

    &--open {
      transform: translateX(0);
    }
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: $spacing-md $spacing-md $spacing-sm;
    flex-shrink: 0;
  }

  &__heading {
    font-size: $font-size-sm;
    font-weight: 600;
    color: $color-text-muted;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  &__count {
    font-size: $font-size-xs;
    color: $color-text-dim;
    background: $color-surface-2;
    padding: 2px 7px;
    border-radius: 10px;
  }

  &__new-btn {
    display: flex;
    align-items: center;
    gap: $spacing-sm;
    margin: 0 $spacing-sm $spacing-sm;
    padding: $spacing-sm $spacing-md;
    border: 1px dashed $color-border;
    border-radius: $radius-md;
    background: none;
    color: $color-text-muted;
    font-size: $font-size-sm;
    font-family: $font-family;
    cursor: pointer;
    transition: border-color $transition-fast, color $transition-fast, background $transition-fast;

    &:not(:disabled):hover {
      border-color: $color-accent;
      color: $color-accent;
      background: rgba($color-accent, 0.05);
    }

    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
  }

  &__limit-warning {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0 $spacing-sm $spacing-sm;
    padding: $spacing-xs $spacing-sm;
    background: rgba($color-warning, 0.1);
    border: 1px solid rgba($color-warning, 0.3);
    border-radius: $radius-sm;
    font-size: $font-size-xs;
    color: $color-warning;
  }

  &__items {
    flex: 1;
    overflow-y: auto;
    padding: 0 $spacing-xs $spacing-md;
  }

  &__empty {
    padding: $spacing-xl $spacing-md;
    text-align: center;
    color: $color-text-dim;
    font-size: $font-size-sm;
    line-height: 1.8;
  }
}
</style>
