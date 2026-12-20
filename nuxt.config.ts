import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const _dirname = dirname(fileURLToPath(import.meta.url))

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devtools: { enabled: false },
  ssr: false,

  // Output to dist/ for Capacitor
  nitro: {
    output: {
      publicDir: 'dist'
    }
  },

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

  components: [
    { path: '~/components', pathPrefix: false },
  ],

  imports: {
    dirs: ['stores', 'composables'],
  },

  css: ['~/assets/scss/main.scss'],

  // Disable Nuxt's TypeScript features that require .nuxt/tsconfig.app.json
  typescript: {
    strict: false,
    typeCheck: false,
    shim: false,
  },

  // Hook into Vite to patch vite-plugin-vue's script options
  // so it does NOT try to resolve tsconfig files via TSConfck
  hooks: {
    'vite:extendConfig'(config) {
      // Find and patch @vitejs/plugin-vue to disable ts options
      if (Array.isArray(config.plugins)) {
        config.plugins = config.plugins.map((p: any) => {
          if (p && p.name === 'vite:vue') {
            const original = p.transform?.bind(p)
            return {
              ...p,
              options: {
                ...p.options,
                script: {
                  ...p.options?.script,
                  // Provide inline tsconfig to skip file lookup
                  babelParserPlugins: [],
                }
              }
            }
          }
          return p
        })
      }
    }
  },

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
    esbuild: {
      tsconfigRaw: {
        compilerOptions: {
          experimentalDecorators: true,
          useDefineForClassFields: true,
          jsx: 'preserve',
          target: 'ESNext',
        }
      }
    },
  },
})
