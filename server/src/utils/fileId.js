import { randomBytes } from 'node:crypto'

/** 生成内容寻址文件名：时间戳hex-随机hex，绝不使用原始文件名（防路径穿越/重名） */
export function newFileId() {
  return `${Date.now().toString(16)}-${randomBytes(6).toString('hex')}`
}
