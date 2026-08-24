import * as service from '../services/like.service.js'

export async function toggleLike(req, res, next) {
  try {
    const { clientId } = req.body
    res.json(await service.toggleLike(req.params.id, clientId))
  } catch (err) {
    next(err)
  }
}

export async function getLikeStatus(req, res, next) {
  try {
    const { clientId } = req.query
    res.json(await service.getLikeStatus(req.params.id, clientId))
  } catch (err) {
    next(err)
  }
}
