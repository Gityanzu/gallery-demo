import pg from 'pg'
import { config } from '../config.js'

export const pool = new pg.Pool(config.db)

pool.on('error', (err) => {
  console.error('[pg] 连接池异常：', err.message)
})

/** 参数化查询（repo 层唯一入口） */
export function query(text, params) {
  return pool.query(text, params)
}

/** 事务包装：fn(client) 内所有查询在同一事务中执行 */
export async function withTransaction(fn) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}
