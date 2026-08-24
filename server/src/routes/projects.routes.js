import { Router } from 'express'
import { listProjects, createProject, getProject, deleteProject } from '../controllers/projects.controller.js'
import { uploadProjectFiles } from '../middleware/upload.js'
import { validateProjectBody } from '../middleware/validate.js'

const router = Router()

router.get('/', listProjects)
router.post('/', uploadProjectFiles, validateProjectBody, createProject)
router.get('/:id', getProject)
router.delete('/:id', deleteProject)

export default router
