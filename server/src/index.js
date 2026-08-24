import express from 'express'
import cors from 'cors'
import compression from 'compression'
import morgan from 'morgan'
import { config } from './config.js'
import { pool } from './db/index.js'
import projectsRoutes from './routes/projects.routes.js'

const app = express()

app.use(cors())
app.use(compression())
app.use(morgan('dev'))
app.use(express.json())

// 业务路由
app.use('/api/projects', projectsRoutes)

// 健康检查（含 DB 连通性）
app.get('/api/health', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT NOW() AS now')
    res.json({ ok: true, db: rows[0].now })
  } catch (err) {
    res.status(503).json({ ok: false, message: err.message })
  }
})

// 统一错误处理
app.use((err, _req, res, _next) => {
  console.error('[server] 未捕获错误：', err)
  res.status(err.status || 500).json({ code: err.status || 500, message: err.message || '服务器内部错误' })
})

app.listen(config.port, () => {
  console.log(`[server] listening on http://localhost:${config.port}`)
})
