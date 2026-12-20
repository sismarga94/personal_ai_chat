<template>
  <div class="app-layout">
    <slot />
  </div>
</template>

<style lang="scss">
@use '~/assets/scss/variables' as *;

.app-layout {
  display: flex;
  height: 100dvh;
  width: 100%;
  overflow: hidden;
  background: $color-bg;
}
</style>
