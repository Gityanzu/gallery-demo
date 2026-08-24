import { createRouter, createWebHistory } from 'vue-router'

// 路由表：全部路由懒加载（页面级代码分割），按需加载视图 chunk
const routes = [
  { path: '/', name: 'gallery', component: () => import('../views/GalleryView.vue') }, // 画廊：懒加载 + 无限滚动
  { path: '/upload', name: 'upload', component: () => import('../views/UploadView.vue') }, // 上传页：队列并发上传
  { path: '/view/:id', name: 'detail', component: () => import('../views/DetailView.vue') }, // 详情页：查看器 + 评论点赞
]

export default createRouter({
  history: createWebHistory(), // HTML5 History 模式
  routes,
})
