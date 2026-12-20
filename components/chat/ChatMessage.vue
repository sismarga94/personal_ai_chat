<template>
  <div
    class="chat-message"
    :class="{
      'chat-message--user': message.role === 'user',
      'chat-message--ai': message.role === 'model',
      'chat-message--streaming': message.isStreaming,
    }"
  >
    <div class="chat-message__avatar">
      <span v-if="message.role === 'user'">You</span>
      <span v-else>AI</span>
    </div>
    <div class="chat-message__body">
      <div
        v-if="message.role === 'model'"
        class="chat-message__content markdown-body"
        v-html="renderedContent"
      />
      <div v-else class="chat-message__content chat-message__content--plain">
        {{ message.content }}
      </div>
      <div class="chat-message__meta">
        <span class="chat-message__time">{{ formattedTime }}</span>
        <span v-if="message.isStreaming" class="chat-message__streaming-dot" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { marked } from 'marked'
import hljs from 'highlight.js'
import type { UIMessage } from '~/types'

const props = defineProps<{
  message: UIMessage
}>()

// Configure marked with syntax highlighting once
marked.setOptions({
  gfm: true,
  breaks: true,
})

const renderer = new marked.Renderer()
renderer.code = ({ text, lang }: { text: string; lang?: string }) => {
  const language = lang && hljs.getLanguage(lang) ? lang : 'plaintext'
  const highlighted = hljs.highlight(text, { language }).value
  return `<pre><code class="hljs language-${language}">${highlighted}</code></pre>`
}
marked.use({ renderer })

const renderedContent = computed(() => {
  if (!props.message.content && props.message.isStreaming) return '<span class="cursor-blink">▌</span>'
  return marked(props.message.content) as string
})

const formattedTime = computed(() => {
  return new Date(props.message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
})
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.chat-message {
  display: flex;
  gap: $spacing-md;
  padding: $spacing-md $spacing-md;
  transition: background $transition-fast;

  &:hover {
    background: rgba(255,255,255,0.015);
  }

  &--user {
    flex-direction: row-reverse;

    .chat-message__body {
      align-items: flex-end;
    }

    .chat-message__content {
      background: $color-user-bubble;
      border-radius: $radius-lg $radius-lg $radius-sm $radius-lg;
    }

    .chat-message__meta {
      justify-content: flex-end;
    }
  }

  &--ai {
    .chat-message__content {
      background: $color-ai-bubble;
      border: 1px solid $color-border;
      border-radius: $radius-sm $radius-lg $radius-lg $radius-lg;
    }
  }

  &--streaming {
    .chat-message__content {
      border-color: $color-accent;
    }
  }

  &__avatar {
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: $font-size-xs;
    font-weight: 700;
    letter-spacing: 0.03em;
    background: $color-surface-2;
    color: $color-text-muted;
    margin-top: 2px;
  }

  &__body {
    display: flex;
    flex-direction: column;
    gap: 4px;
    max-width: calc(100% - 48px);
  }

  &__content {
    padding: $spacing-sm $spacing-md;
    font-size: $font-size-base;
    line-height: 1.65;
    word-break: break-word;

    &--plain {
      white-space: pre-wrap;
    }
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: $spacing-xs;
    padding: 0 $spacing-xs;
  }

  &__time {
    font-size: $font-size-xs;
    color: $color-text-dim;
  }

  &__streaming-dot {
    width: 6px;
    height: 6px;
    background: $color-accent;
    border-radius: 50%;
    animation: pulse 1s infinite;
  }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

:global(.cursor-blink) {
  animation: blink 0.8s step-end infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}
</style>
