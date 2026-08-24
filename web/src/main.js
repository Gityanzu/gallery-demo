import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './styles/main.css'

// 应用入口：挂载 Vue 应用并注册 Pinia 状态管理与路由
const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
