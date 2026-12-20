import { createRouter, createWebHashHistory } from 'vue-router'
import IndexPage from './pages/index.vue'

const router = createRouter({
  // Use hash history — works with Capacitor file:// protocol
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: IndexPage },
  ]
})

export default router
