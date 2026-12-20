<template>
  <div
    class="conv-item"
    :class="{ 'conv-item--active': isActive }"
    @click="$emit('select', conversation.id)"
  >
    <div class="conv-item__content">
      <p class="conv-item__title">{{ conversation.title }}</p>
      <p class="conv-item__meta">
        <span>{{ formattedDate }}</span>
        <span v-if="conversation.messageCount > 0">· {{ conversation.messageCount }} msg</span>
      </p>
      <p v-if="conversation.lastMessage" class="conv-item__preview">
        {{ truncatedPreview }}
      </p>
    </div>
    <button
      class="conv-item__delete"
      aria-label="Delete conversation"
      @click.stop="$emit('delete', conversation.id)"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="3 6 5 6 21 6"/>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
      </svg>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ConversationWithLastMessage } from '~/types'

const props = defineProps<{
  conversation: ConversationWithLastMessage
  isActive: boolean
}>()

defineEmits<{
  select: [id: string]
  delete: [id: string]
}>()

const formattedDate = computed(() => {
  const now = Date.now()
  const diff = now - props.conversation.updatedAt
  const minutes = Math.floor(diff / 60_000)
  const hours = Math.floor(diff / 3_600_000)
  const days = Math.floor(diff / 86_400_000)

  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  return `${days}d ago`
})

const truncatedPreview = computed(() => {
  const p = props.conversation.lastMessage ?? ''
  return p.length > 60 ? p.slice(0, 57) + '...' : p
})
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.conv-item {
  display: flex;
  align-items: flex-start;
  gap: $spacing-sm;
  padding: $spacing-sm $spacing-md;
  border-radius: $radius-md;
  cursor: pointer;
  transition: background $transition-fast;
  position: relative;

  &:hover {
    background: $color-surface-2;

    .conv-item__delete {
      opacity: 1;
    }
  }

  &--active {
    background: $color-surface-2;
    border-left: 2px solid $color-accent;
    padding-left: calc($spacing-md - 2px);
  }

  &__content {
    flex: 1;
    min-width: 0;
  }

  &__title {
    font-size: $font-size-sm;
    font-weight: 600;
    color: $color-text;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__meta {
    font-size: $font-size-xs;
    color: $color-text-dim;
    margin-top: 2px;
    display: flex;
    gap: 4px;
  }

  &__preview {
    font-size: $font-size-xs;
    color: $color-text-muted;
    margin-top: 3px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__delete {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border: none;
    background: none;
    color: $color-text-muted;
    border-radius: $radius-sm;
    cursor: pointer;
    opacity: 0;
    transition: opacity $transition-fast, background $transition-fast, color $transition-fast;
    margin-top: 2px;

    &:hover {
      background: rgba($color-error, 0.15);
      color: $color-error;
    }
  }
}
</style>
