<template>
  <header class="chat-header">
    <div class="chat-header__left">
      <button
        v-if="showMenuToggle"
        class="chat-header__menu-btn"
        aria-label="Toggle sidebar"
        @click="$emit('toggle-sidebar')"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="3" y1="6" x2="21" y2="6"/>
          <line x1="3" y1="12" x2="21" y2="12"/>
          <line x1="3" y1="18" x2="21" y2="18"/>
        </svg>
      </button>
      <div class="chat-header__title-group">
        <span class="chat-header__app-name">Personal AI Chat</span>
        <span class="chat-header__model">{{ model }}</span>
      </div>
    </div>
    <div class="chat-header__right">
      <slot name="actions" />
    </div>
  </header>
</template>

<script setup lang="ts">
defineProps<{
  model?: string
  showMenuToggle?: boolean
}>()
defineEmits<{
  'toggle-sidebar': []
}>()
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: $header-height;
  padding: 0 $spacing-md;
  border-bottom: 1px solid $color-border;
  background: $color-surface;
  flex-shrink: 0;

  &__left {
    display: flex;
    align-items: center;
    gap: $spacing-sm;
  }

  &__menu-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border: none;
    background: none;
    color: $color-text-muted;
    border-radius: $radius-sm;
    cursor: pointer;
    transition: background $transition-fast, color $transition-fast;

    &:hover {
      background: $color-surface-2;
      color: $color-text;
    }
  }

  &__title-group {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  &__app-name {
    font-size: $font-size-base;
    font-weight: 600;
    color: $color-text;
    line-height: 1.2;
  }

  &__model {
    font-size: $font-size-xs;
    color: $color-accent;
    font-weight: 500;
    letter-spacing: 0.02em;
  }

  &__right {
    display: flex;
    align-items: center;
    gap: $spacing-sm;
  }
}
</style>
