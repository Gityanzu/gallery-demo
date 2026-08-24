import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/', name: 'gallery', component: () => import('../views/GalleryView.vue') },
  { path: '/upload', name: 'upload', component: () => import('../views/UploadView.vue') },
  { path: '/view/:id', name: 'detail', component: () => import('../views/DetailView.vue') },
]

export default createRouter({
  history: createWebHistory(),
  routes,
})
