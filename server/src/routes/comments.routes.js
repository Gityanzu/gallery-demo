import { Router } from 'express'
import { listComments, addComment, updateComment, removeComment } from '../controllers/comments.controller.js'

const router = Router()

router.get('/projects/:id/comments', listComments)
router.post('/projects/:id/comments', addComment)
router.put('/comments/:id', updateComment)
router.delete('/comments/:id', removeComment)

export default router
