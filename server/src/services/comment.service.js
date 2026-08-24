import * as repo from '../repositories/comment.repo.js'
import * as projectRepo from '../repositories/project.repo.js'
import { withTransaction } from '../db/index.js'
import { httpError } from '../utils/errors.js'

const MAX_PAGE_SIZE = 50
const CLIENT_ID_RE = /^[A-Za-z0-9-]{8,64}$/

/** clientId 合法性：8~64 位字母/数字/连字符（crypto.randomUUID 格式） */
function assertClientId(clientId) {
  if (!clientId || !CLIENT_ID_RE.test(clientId)) {
    throw httpError(400, 'clientId 不合法')
  }
}

export async function listComments(projectId, { page = 1, pageSize = 20 } = {}) {
  const safePage = Math.max(Number(page) || 1, 1)
  const safeSize = Math.min(Math.max(Number(pageSize) || 20, 1), MAX_PAGE_SIZE)
  const offset = (safePage - 1) * safeSize

  const [list, total] = await Promise.all([
    repo.findPageByProject(projectId, { limit: safeSize, offset }),
    repo.countByProject(projectId),
  ])

  return {
    list: list.map(toDto),
    total,
    page: safePage,
    pageSize: safeSize,
    hasMore: offset + list.length < total,
  }
}

export async function addComment(projectId, { clientId, author, content }) {
  assertClientId(clientId)
  const text = content?.trim()
  if (!text) throw httpError(400, '评论内容不能为空')
  if (text.length > 500) throw httpError(400, '评论最长 500 字符')
  const name = author?.trim() || '匿名'
  if (name.length > 20) throw httpError(400, '昵称最长 20 字符')

  await assertProjectExists(projectId)

  // 插入评论与冗余计数同事务
  const row = await withTransaction(async (client) => {
    const inserted = await repo.insert({ projectId, clientId, author: name, content: text }, client)
    await repo.incrementCommentCount(projectId, client)
    return inserted
  })
  return toDto(row)
}

export async function updateComment(id, { clientId, content }) {
  assertClientId(clientId)
  const text = content?.trim()
  if (!text) throw httpError(400, '评论内容不能为空')
  if (text.length > 500) throw httpError(400, '评论最长 500 字符')

  // 归属校验：非创建者（或旧版无归属评论）修改不到数据，统一按 404 处理避免泄露存在性
  const row = await repo.updateContent(id, clientId, text)
  if (!row) throw httpError(404, '评论不存在')
  return toDto(row)
}

export async function removeComment(id, clientId) {
  assertClientId(clientId)
  // 删除评论与冗余计数同事务；归属校验同上
  await withTransaction(async (client) => {
    const removed = await repo.removeById(id, clientId, client)
    if (!removed) throw httpError(404, '评论不存在')
    await repo.decrementCommentCount(removed.project_id, client)
  })
}

async function assertProjectExists(projectId) {
  if (!(await projectRepo.findById(projectId))) {
    throw httpError(404, '项目不存在')
  }
}

function toDto(row) {
  return {
    id: row.id,
    projectId: row.project_id,
    author: row.author,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}
