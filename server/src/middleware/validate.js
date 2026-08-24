import { unlink } from 'node:fs/promises'
import { httpError } from '../utils/errors.js'

/** 清理本次请求已落盘的上传文件（校验失败时防孤儿文件） */
async function cleanupFiles(req) {
  const files = Object.values(req.files || {}).flat()
  await Promise.all(files.map(async (f) => {
    try {
      await unlink(f.path)
    } catch {
      /* 文件不存在则忽略 */
    }
  }))
}

/** 上传请求体校验（type 枚举、字段长度）；type 主校验在 upload fileFilter 内，此处兜底 */
export async function validateProjectBody(req, _res, next) {
  const { type, title, description } = req.body
  if (!type || !['image', 'model'].includes(type)) {
    await cleanupFiles(req)
    return next(httpError(400, 'type 必须为 image 或 model'))
  }
  if (title && title.length > 100) {
    await cleanupFiles(req)
    return next(httpError(400, '标题最长 100 字符'))
  }
  if (description && description.length > 500) {
    await cleanupFiles(req)
    return next(httpError(400, '描述最长 500 字符'))
  }
  next()
}
