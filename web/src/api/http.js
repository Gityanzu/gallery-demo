import axios from 'axios'
import { ElMessage } from 'element-plus'

const http = axios.create({
  baseURL: '/api',
  timeout: 120000, // 大模型上传放宽
})

http.interceptors.response.use(
  (res) => res.data,
  async (err) => {
    const { config } = err
    // GET 请求失败做 1 次退避重试
    if (config?.method === 'get' && !config._retried) {
      config._retried = true
      await new Promise((r) => setTimeout(r, 300))
      return http(config)
    }
    const msg = err.response?.data?.message || err.message || '请求失败'
    if (!config?.silent) ElMessage.error(msg)
    return Promise.reject(err)
  },
)

export default http
