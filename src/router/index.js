import { createRouter, createWebHistory } from 'vue-router'
const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('../views/HomeView.vue')
  },
  {
    path: '/tree',
    name: 'tree',
    component: () => import('../views/TreeView.vue')
  },
  {
    path: '/newtree',
    name: 'newtree',
    component: () => import('../views/newtree.vue')
  },
  {
    path: '/treet',
    name: 'treet',
    component: () => import('../views/treet.vue')
  }
]
const router = createRouter({
  history: createWebHistory(),
  routes
})
export default router
