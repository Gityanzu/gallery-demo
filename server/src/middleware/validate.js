import { httpError } from '../utils/errors.js'

/** 上传请求体校验（type 枚举、字段长度） */
export function validateProjectBody(req, _res, next) {
  const { type, title, description } = req.body
  if (!type || !['image', 'model'].includes(type)) {
    return next(httpError(400, 'type 必须为 image 或 model'))
  }
  if (title && title.length > 100) {
    return next(httpError(400, '标题最长 100 字符'))
  }
  if (description && description.length > 500) {
    return next(httpError(400, '描述最长 500 字符'))
  }
  next()
}
