<template>
  <NuxtPage />
</template>

<script setup lang="ts">
import { onMounted } from 'vue'

onMounted(async () => {
  try {
    // Dynamic import keeps Capacitor out of the SSG build graph entirely
    const { databaseService } = await import('./infrastructure/database/sqlite/DatabaseService')
    await databaseService.init()
  } catch (err) {
    console.error('[App] Database init failed:', err)
  }
})
</script>
