import express from 'express'
import cors from 'cors'
import compression from 'compression'
import morgan from 'morgan'
import { config } from './config.js'
import { pool } from './db/index.js'
import projectsRoutes from './routes/projects.routes.js'
import commentsRoutes from './routes/comments.routes.js'
import likesRoutes from './routes/likes.routes.js'

const app = express()

app.use(cors())
app.use(compression())
app.use(morgan('dev'))
app.use(express.json())

// 上传文件静态托管（内容寻址文件名 → 长缓存）
app.use('/uploads', express.static(config.upload.dir, { maxAge: '1y', immutable: true }))

// 业务路由
app.use('/api/projects', projectsRoutes)
app.use('/api', commentsRoutes)
app.use('/api', likesRoutes)

// 健康检查（含 DB 连通性）
app.get('/api/health', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT NOW() AS now')
    res.json({ ok: true, db: rows[0].now })
  } catch (err) {
    res.status(503).json({ ok: false, message: err.message })
  }
})

// 统一错误处理：5xx 不向客户端泄露内部细节（路径/sharp 解码等），仅记录日志
app.use((err, _req, res, _next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ code: 413, message: '文件大小超出限制（最大 100MB）' })
  }
  const status = err.status || 500
  if (status >= 500) {
    console.error('[server] 未捕获错误：', err)
    return res.status(500).json({ code: 500, message: '服务器内部错误' })
  }
  res.status(status).json({ code: status, message: err.message || '请求错误' })
})

app.listen(config.port, () => {
  console.log(`[server] listening on http://localhost:${config.port}`)
})
