import * as repo from '../repositories/project.repo.js'

const MAX_PAGE_SIZE = 50

export async function listProjects({ page = 1, pageSize = 12, type, keyword } = {}) {
  const safePage = Math.max(Number(page) || 1, 1)
  const safeSize = Math.min(Math.max(Number(pageSize) || 12, 1), MAX_PAGE_SIZE)
  const offset = (safePage - 1) * safeSize

  const [list, total] = await Promise.all([
    repo.findPage({ type, keyword, limit: safeSize, offset }),
    repo.countPage({ type, keyword }),
  ])

  return {
    list: list.map(toDto),
    total,
    page: safePage,
    pageSize: safeSize,
    hasMore: offset + list.length < total,
  }
}

function toDto(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    type: row.type,
    fileUrl: `/${row.file_path}`,
    thumbUrl: row.thumb_path ? `/${row.thumb_path}` : null,
    coverUrl: row.cover_path ? `/${row.cover_path}` : null,
    fileSize: row.file_size,
    mimeType: row.mime_type,
    likeCount: row.like_count,
    commentCount: row.comment_count,
    createdAt: row.created_at,
  }
}
