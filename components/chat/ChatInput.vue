<template>
  <div class="chat-input">
    <div class="chat-input__wrapper">
      <textarea
        ref="textareaRef"
        v-model="inputText"
        class="chat-input__textarea"
        placeholder="Message Gemini..."
        rows="1"
        :disabled="disabled"
        @keydown.enter.exact.prevent="handleSend"
        @keydown.shift.enter="() => {}"
        @input="autoResize"
      />
      <button
        class="chat-input__send-btn"
        :disabled="disabled || !inputText.trim()"
        :class="{ 'chat-input__send-btn--active': inputText.trim() && !disabled }"
        aria-label="Send message"
        @click="handleSend"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="22" y1="2" x2="11" y2="13"/>
          <polygon points="22 2 15 22 11 13 2 9 22 2"/>
        </svg>
      </button>
    </div>
    <p class="chat-input__hint">Enter to send · Shift+Enter for new line</p>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick } from 'vue'

const props = defineProps<{
  disabled?: boolean
}>()

const emit = defineEmits<{
  send: [message: string]
}>()

const inputText = ref('')
const textareaRef = ref<HTMLTextAreaElement | null>(null)

function handleSend() {
  if (!inputText.value.trim() || props.disabled) return
  emit('send', inputText.value.trim())
  inputText.value = ''
  nextTick(() => {
    if (textareaRef.value) {
      textareaRef.value.style.height = 'auto'
    }
  })
}

function autoResize() {
  if (!textareaRef.value) return
  textareaRef.value.style.height = 'auto'
  textareaRef.value.style.height = Math.min(textareaRef.value.scrollHeight, 160) + 'px'
}
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.chat-input {
  padding: $spacing-sm $spacing-md $spacing-md;
  border-top: 1px solid $color-border;
  background: $color-surface;
  flex-shrink: 0;

  &__wrapper {
    display: flex;
    align-items: flex-end;
    gap: $spacing-sm;
    background: $color-surface-2;
    border: 1px solid $color-border;
    border-radius: $radius-lg;
    padding: $spacing-sm $spacing-sm $spacing-sm $spacing-md;
    transition: border-color $transition-fast;

    &:focus-within {
      border-color: $color-accent;
    }
  }

  &__textarea {
    flex: 1;
    background: none;
    border: none;
    outline: none;
    resize: none;
    color: $color-text;
    font-family: $font-family;
    font-size: $font-size-base;
    line-height: 1.6;
    padding: 4px 0;
    max-height: 160px;
    overflow-y: auto;

    &::placeholder {
      color: $color-text-dim;
    }

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }

  &__send-btn {
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    border: none;
    border-radius: 50%;
    background: $color-surface;
    color: $color-text-dim;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: not-allowed;
    transition: background $transition-fast, color $transition-fast;

    &--active {
      background: $color-accent;
      color: #fff;
      cursor: pointer;

      &:hover {
        background: $color-accent-hover;
      }
    }

    &:disabled {
      opacity: 0.6;
    }
  }

  &__hint {
    font-size: $font-size-xs;
    color: $color-text-dim;
    text-align: center;
    margin-top: 6px;
  }
}
</style>
