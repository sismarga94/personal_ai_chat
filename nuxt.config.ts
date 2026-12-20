import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const _dirname = dirname(fileURLToPath(import.meta.url))

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devtools: { enabled: false },
  ssr: false, // SPA mode for Capacitor

  modules: [
    '@pinia/nuxt',
  ],

  runtimeConfig: {
    public: {
      geminiApiKey: process.env.GEMINI_API_KEY || '',
      geminiModel: 'gemini-4-hydrogen',
    }
  },

  app: {
    baseURL: '/',
    head: {
      title: 'Personal AI Chat',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Personal AI Chat powered by Gemini Hydrogen' },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      ],
    }
  },

  // Components auto-import from project root
  components: [
    { path: '~/components', pathPrefix: false },
  ],

  // Auto-import composables and stores from root
  imports: {
    dirs: ['stores', 'composables'],
  },

  css: ['~/assets/scss/main.scss'],

  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `@use "${resolve(_dirname, 'assets/scss/_variables.scss').replace(/\\/g, '/')}" as *;`
        }
      }
    },
    optimizeDeps: {
      exclude: ['@capacitor-community/sqlite', '@capacitor/core'],
    },
  },

  typescript: {
    strict: false,
    typeCheck: false,
    shim: false,
  }
})
