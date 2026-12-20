<template>
  <div class="chat-loading">
    <div class="chat-loading__dots">
      <span /><span /><span />
    </div>
    <p class="chat-loading__label">Gemini is thinking...</p>
  </div>
</template>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.chat-loading {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: $spacing-sm $spacing-md;
  color: $color-text-muted;

  &__dots {
    display: flex;
    gap: 4px;
    align-items: center;

    span {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: $color-accent;
      animation: bounce 1.2s infinite;

      &:nth-child(2) { animation-delay: 0.2s; }
      &:nth-child(3) { animation-delay: 0.4s; }
    }
  }

  &__label {
    font-size: $font-size-sm;
    color: $color-text-muted;
  }
}

@keyframes bounce {
  0%, 80%, 100% { transform: translateY(0); opacity: 0.6; }
  40% { transform: translateY(-5px); opacity: 1; }
}
</style>
