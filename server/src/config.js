import 'dotenv/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export const config = {
  port: Number(process.env.PORT || 3000),
  db: {
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || 'gallery',
    user: process.env.PGUSER || 'gallery',
    password: process.env.PGPASSWORD || 'gallery',
    max: 10, // 连接池上限
  },
  upload: {
    dir: path.resolve(__dirname, '../../data/uploads'),
    imageMaxBytes: 10 * 1024 * 1024,  // 图片 10MB
    modelMaxBytes: 100 * 1024 * 1024, // 模型 100MB
    coverMaxBytes: 5 * 1024 * 1024,   // 封面 5MB
  },
}
