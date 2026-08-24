import { query } from '../db/index.js'

const SELECT_COLS = 'id, project_id, author, content, created_at, updated_at'

/** 事务内用 client.query，否则用连接池 query */
const exec = (client) => (client ? client.query.bind(client) : query)

export async function findPageByProject(projectId, { limit, offset }, client) {
  const { rows } = await exec(client)(
    `SELECT ${SELECT_COLS} FROM comments WHERE project_id = $1
     ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3`,
    [projectId, limit, offset],
  )
  return rows
}

export async function countByProject(projectId, client) {
  const { rows } = await exec(client)(
    'SELECT COUNT(*)::int AS total FROM comments WHERE project_id = $1',
    [projectId],
  )
  return rows[0].total
}

export async function findById(id, client) {
  const { rows } = await exec(client)(`SELECT ${SELECT_COLS} FROM comments WHERE id = $1`, [id])
  return rows[0] || null
}

export async function insert({ projectId, clientId, author, content }, client) {
  const { rows } = await exec(client)(
    `INSERT INTO comments (project_id, client_id, author, content) VALUES ($1, $2, $3, $4)
     RETURNING ${SELECT_COLS}`,
    [projectId, clientId, author, content],
  )
  return rows[0]
}

export async function updateContent(id, clientId, content, client) {
  // 归属校验：仅创建者（client_id 匹配）可修改，旧评论（NULL）不可编辑
  const { rows } = await exec(client)(
    `UPDATE comments SET content = $3, updated_at = NOW()
     WHERE id = $1 AND client_id = $2
     RETURNING ${SELECT_COLS}`,
    [id, clientId, content],
  )
  return rows[0] || null
}

export async function removeById(id, clientId, client) {
  const { rows } = await exec(client)(
    'DELETE FROM comments WHERE id = $1 AND client_id = $2 RETURNING project_id',
    [id, clientId],
  )
  return rows[0] || null
}

// ---- projects 冗余计数（与评论写操作同事务） ----
export async function incrementCommentCount(projectId, client) {
  await client.query('UPDATE projects SET comment_count = comment_count + 1 WHERE id = $1', [projectId])
}

export async function decrementCommentCount(projectId, client) {
  await client.query(
    'UPDATE projects SET comment_count = GREATEST(comment_count - 1, 0) WHERE id = $1',
    [projectId],
  )
}
