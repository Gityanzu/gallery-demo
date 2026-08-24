import * as repo from '../repositories/like.repo.js'
import * as projectRepo from '../repositories/project.repo.js'
import { withTransaction } from '../db/index.js'
import { httpError } from '../utils/errors.js'

/**
 * 点赞/取消（幂等 toggle）：
 * 先 INSERT ... ON CONFLICT DO NOTHING，受影响行数为 0 说明已赞过 → 转 DELETE；
 * 与 projects.like_count 冗余计数在同一事务，天然防并发重复点赞。
 */
const CLIENT_ID_RE = /^[A-Za-z0-9-]{8,64}$/

/** clientId 合法性：8~64 位字母/数字/连字符（crypto.randomUUID 格式），防超长字符串灌库 */
function assertClientId(clientId) {
  if (!clientId || !CLIENT_ID_RE.test(clientId)) {
    throw httpError(400, 'clientId 不合法')
  }
}

export async function toggleLike(projectId, clientId) {
  assertClientId(clientId)
  await assertProjectExists(projectId)

  return withTransaction(async (client) => {
    const inserted = await repo.tryInsert(projectId, clientId, client)
    if (inserted === 0) {
      await repo.remove(projectId, clientId, client)
      await repo.decrementLikeCount(projectId, client)
      return { liked: false, likeCount: await repo.getLikeCount(projectId, client) }
    }
    await repo.incrementLikeCount(projectId, client)
    return { liked: true, likeCount: await repo.getLikeCount(projectId, client) }
  })
}

export async function getLikeStatus(projectId, clientId) {
  if (!clientId) return { liked: false }
  return { liked: await repo.exists(projectId, clientId) }
}

async function assertProjectExists(projectId) {
  if (!(await projectRepo.findById(projectId))) {
    throw httpError(404, '项目不存在')
  }
}
