import sharp from 'sharp'
import path from 'node:path'
import { config } from '../config.js'

/**
 * 生成 320px WebP 缩略图（gif 取首帧）
 * @returns {Promise<string>} 相对路径，如 uploads/thumbs/xxx.webp
 */
export async function createThumbnail(srcPath, { width = 320, height = 320 } = {}) {
  const name = `${path.basename(srcPath, path.extname(srcPath))}.webp`
  const dest = path.join(config.upload.dir, 'thumbs', name)
  await sharp(srcPath)
    .resize(width, height, { fit: 'cover' })
    .webp({ quality: 80 })
    .toFile(dest)
  return `uploads/thumbs/${name}`
}
