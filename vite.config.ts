import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue()],

  resolve: {
    alias: {
      '~': resolve(__dirname, 'src'),
      '@': resolve(__dirname, 'src'),
    }
  },

  css: {
    preprocessorOptions: {
      scss: {
        additionalData: `@use "${resolve(__dirname, 'src/assets/scss/_variables.scss').replace(/\\/g, '/')}" as *;`
      }
    }
  },

  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },

  optimizeDeps: {
    exclude: ['@capacitor-community/sqlite', '@capacitor/core'],
  },

  define: {
    __GEMINI_API_KEY__: JSON.stringify(process.env.GEMINI_API_KEY || ''),
    __GEMINI_MODEL__: JSON.stringify(process.env.GEMINI_MODEL || 'gemini-4-hydrogen'),
  }
})
