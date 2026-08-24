import * as repo from '../repositories/comment.repo.js'
import * as projectRepo from '../repositories/project.repo.js'
import { withTransaction } from '../db/index.js'
import { httpError } from '../utils/errors.js'

const MAX_PAGE_SIZE = 50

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

export async function addComment(projectId, { author, content }) {
  const text = content?.trim()
  if (!text) throw httpError(400, '评论内容不能为空')
  if (text.length > 500) throw httpError(400, '评论最长 500 字符')
  const name = author?.trim() || '匿名'
  if (name.length > 20) throw httpError(400, '昵称最长 20 字符')

  await assertProjectExists(projectId)

  // 插入评论与冗余计数同事务
  const row = await withTransaction(async (client) => {
    const inserted = await repo.insert({ projectId, author: name, content: text }, client)
    await repo.incrementCommentCount(projectId, client)
    return inserted
  })
  return toDto(row)
}

export async function updateComment(id, { content }) {
  const text = content?.trim()
  if (!text) throw httpError(400, '评论内容不能为空')
  if (text.length > 500) throw httpError(400, '评论最长 500 字符')

  const row = await repo.updateContent(id, text)
  if (!row) throw httpError(404, '评论不存在')
  return toDto(row)
}

export async function removeComment(id) {
  // 删除评论与冗余计数同事务
  await withTransaction(async (client) => {
    const removed = await repo.removeById(id, client)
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
