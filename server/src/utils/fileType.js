// 上传类型白名单与目录映射

export const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif'])
export const MODEL_EXTS = new Set(['.glb', '.gltf', '.obj', '.stl', '.fbx'])

export const isAllowedImage = (ext) => IMAGE_EXTS.has(ext.toLowerCase())
export const isAllowedModel = (ext) => MODEL_EXTS.has(ext.toLowerCase())
export const isAllowedCover = isAllowedImage

/** 项目类型 → 存储子目录 */
export const TYPE_DIR = { image: 'images', model: 'models' }
