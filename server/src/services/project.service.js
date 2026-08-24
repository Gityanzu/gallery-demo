import { nanoid } from 'nanoid'
import { unlink } from 'node:fs/promises'
import path from 'node:path'
import * as repo from '../repositories/project.repo.js'
import { config } from '../config.js'
import { createThumbnail } from '../utils/thumbnail.js'
import { httpError } from '../utils/errors.js'
import { TYPE_DIR } from '../utils/fileType.js'

const MAX_PAGE_SIZE = 50

const SIZE_LIMIT = {
  image: config.upload.imageMaxBytes,
  model: config.upload.modelMaxBytes,
  cover: config.upload.coverMaxBytes,
}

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

export async function createProject({ type, title, description, file, cover }) {
  if (!file) throw httpError(400, '缺少文件字段 file')
  if (file.size > SIZE_LIMIT[type]) {
    await cleanupFiles(file, cover)
    throw httpError(413, `文件超出大小限制（${type === 'model' ? '100MB' : '10MB'}）`)
  }
  if (cover && cover.size > SIZE_LIMIT.cover) {
    await cleanupFiles(file, cover)
    throw httpError(413, '封面超出大小限制（5MB）')
  }

  const id = nanoid(10)
  const filePath = `uploads/${TYPE_DIR[type]}/${file.filename}`
  let thumbPath = null
  let coverPath = null

  try {
    if (type === 'image') {
      // 图片：同步生成 320px WebP 缩略图，保证回显立即可用；
      // sharp 解码失败（伪装图片/损坏）时拒绝入库并清理原图
      try {
        thumbPath = await createThumbnail(file.path)
      } catch {
        await cleanupFiles(file, cover)
        throw httpError(400, '图片内容无法解析，请确认文件有效')
      }
    } else if (cover) {
      coverPath = `uploads/covers/${cover.filename}`
    }

    await repo.insert({
      id,
      title: title?.trim() || '',
      description: description?.trim() || '',
      type,
      fileName: file.filename,
      filePath,
      fileSize: file.size,
      mimeType: file.mimetype,
      thumbPath,
      coverPath,
    })
  } catch (e) {
    // 入库失败（DB 异常等）：清理原图/封面/已生成缩略图，防磁盘残留
    if (thumbPath) await cleanupFiles(null, null, thumbPath)
    await cleanupFiles(file, cover)
    throw e
  }

  return toDto(await repo.findById(id))
}

/** 删除已落盘的上传文件（file/cover 为 multer 对象，thumbPath 为相对路径），容错忽略不存在 */
async function cleanupFiles(file, cover, thumbPath) {
  const paths = []
  if (file) paths.push(file.path)
  if (cover) paths.push(cover.path)
  if (thumbPath) paths.push(path.join(config.upload.dir, thumbPath.slice('uploads/'.length)))
  await Promise.all(paths.map(async (p) => {
    try {
      await unlink(p)
    } catch {
      /* 文件不存在则忽略 */
    }
  }))
}

export async function getProject(id) {
  const row = await repo.findById(id)
  return row ? toDto(row) : null
}

export async function deleteProject(id) {
  const row = await repo.findById(id)
  if (!row) throw httpError(404, '项目不存在')

  await repo.removeById(id) // 评论/点赞随外键 ON DELETE CASCADE 级联删除

  // 清理关联磁盘文件（原图/缩略图/封面），容错忽略不存在
  const files = [row.file_path, row.thumb_path, row.cover_path].filter(Boolean)
  await Promise.all(files.map(async (p) => {
    try {
      await unlink(path.join(config.upload.dir, p.slice('uploads/'.length)))
    } catch {
      /* 文件不存在则忽略 */
    }
  }))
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
