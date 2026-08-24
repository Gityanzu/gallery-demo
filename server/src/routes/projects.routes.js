import { Router } from 'express'
import { listProjects, createProject, getProject, deleteProject } from '../controllers/projects.controller.js'
import { uploadProjectFiles } from '../middleware/upload.js'
import { validateProjectBody } from '../middleware/validate.js'

const router = Router()

router.get('/', listProjects)
// type 校验已在 fileFilter 内（落盘前拦截）；validate 与 createProject 失败时会清理已落盘文件
router.post('/', uploadProjectFiles, validateProjectBody, createProject)
router.get('/:id', getProject)
router.delete('/:id', deleteProject)

export default router
