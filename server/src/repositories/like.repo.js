import { query } from '../db/index.js'

export async function exists(projectId, clientId, client) {
  const exec = client ? client.query.bind(client) : query
  const { rows } = await exec('SELECT 1 FROM likes WHERE project_id = $1 AND client_id = $2', [projectId, clientId])
  return rows.length > 0
}

/** 点赞：唯一约束冲突时不插入（返回受影响行数，0 = 已赞过） */
export async function tryInsert(projectId, clientId, client) {
  const { rowCount } = await client.query(
    'INSERT INTO likes (project_id, client_id) VALUES ($1, $2) ON CONFLICT (project_id, client_id) DO NOTHING',
    [projectId, clientId],
  )
  return rowCount
}

export async function remove(projectId, clientId, client) {
  await client.query('DELETE FROM likes WHERE project_id = $1 AND client_id = $2', [projectId, clientId])
}

export async function getLikeCount(projectId, client) {
  const { rows } = await client.query('SELECT like_count FROM projects WHERE id = $1', [projectId])
  return rows[0]?.like_count ?? 0
}

export async function incrementLikeCount(projectId, client) {
  await client.query('UPDATE projects SET like_count = like_count + 1 WHERE id = $1', [projectId])
}

export async function decrementLikeCount(projectId, client) {
  await client.query('UPDATE projects SET like_count = GREATEST(like_count - 1, 0) WHERE id = $1', [projectId])
}
