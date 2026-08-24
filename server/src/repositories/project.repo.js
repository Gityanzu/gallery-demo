import { query } from '../db/index.js'

// 列表与计数共用的过滤条件（type 精确匹配、keyword 标题模糊）
const FILTER = `($1::text IS NULL OR type = $1) AND ($2::text IS NULL OR title ILIKE '%' || $2 || '%')`

export async function findPage({ type, keyword, limit, offset }) {
  const { rows } = await query(
    `SELECT id, title, description, type, file_name, file_path, file_size,
            mime_type, thumb_path, cover_path, like_count, comment_count, created_at
     FROM projects
     WHERE ${FILTER}
     ORDER BY created_at DESC, id DESC
     LIMIT $3 OFFSET $4`,
    [type || null, keyword || null, limit, offset],
  )
  return rows
}

export async function countPage({ type, keyword }) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS total FROM projects WHERE ${FILTER}`,
    [type || null, keyword || null],
  )
  return rows[0].total
}
