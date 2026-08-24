import { Router } from 'express'
import { toggleLike, getLikeStatus } from '../controllers/likes.controller.js'

const router = Router()

router.post('/projects/:id/like', toggleLike)
router.get('/projects/:id/like/status', getLikeStatus)

export default router
