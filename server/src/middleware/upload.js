import multer from 'multer'
import path from 'node:path'
import { mkdirSync } from 'node:fs'
import { config } from '../config.js'
import { newFileId } from '../utils/fileId.js'
import { isAllowedCover, isAllowedImage, isAllowedModel, TYPE_DIR } from '../utils/fileType.js'
import { httpError } from '../utils/errors.js'

// 预创建存储目录（images/models/covers/thumbs）
for (const dir of ['images', 'models', 'covers', 'thumbs']) {
  mkdirSync(path.join(config.upload.dir, dir), { recursive: true })
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    // 封面走 covers 目录；主文件按项目类型分流
    const sub = file.fieldname === 'cover' ? 'covers' : TYPE_DIR[req.body.type] || 'images'
    cb(null, path.join(config.upload.dir, sub))
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase()
    cb(null, `${newFileId()}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: config.upload.modelMaxBytes }, // 100MB 上限，各类型在 service 层再收紧
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase()
    if (file.fieldname === 'cover') {
      return isAllowedCover(ext) ? cb(null, true) : cb(httpError(400, '封面仅支持 jpg/png/webp/gif'))
    }
    if (req.body.type === 'model') {
      return isAllowedModel(ext) ? cb(null, true) : cb(httpError(400, '模型格式不支持，仅支持 glb/gltf/obj/stl/fbx'))
    }
    return isAllowedImage(ext) ? cb(null, true) : cb(httpError(400, '图片格式不支持，仅支持 jpg/png/webp/gif'))
  },
})

/** 上传中间件：file 必填、cover 可选（前端需将 type 字段置于文件字段之前） */
export const uploadProjectFiles = upload.fields([
  { name: 'file', maxCount: 1 },
  { name: 'cover', maxCount: 1 },
])
