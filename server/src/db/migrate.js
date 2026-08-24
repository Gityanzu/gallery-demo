import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { pool } from './index.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

async function migrate() {
  const sql = readFileSync(path.join(__dirname, 'schema.sql'), 'utf8')
  await pool.query(sql)
  console.log('[db] schema 初始化完成（幂等，可重复执行）')
  await pool.end()
}

migrate().catch((err) => {
  console.error('[db] 初始化失败：', err.message)
  process.exit(1)
})
