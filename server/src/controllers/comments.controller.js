import * as service from '../services/comment.service.js'

export async function listComments(req, res, next) {
  try {
    const { page, pageSize } = req.query
    res.json(await service.listComments(req.params.id, { page, pageSize }))
  } catch (err) {
    next(err)
  }
}

export async function addComment(req, res, next) {
  try {
    const { clientId, author, content } = req.body
    const comment = await service.addComment(req.params.id, { clientId, author, content })
    res.status(201).json(comment)
  } catch (err) {
    next(err)
  }
}

export async function updateComment(req, res, next) {
  try {
    const { clientId, content } = req.body
    res.json(await service.updateComment(req.params.id, { clientId, content }))
  } catch (err) {
    next(err)
  }
}

export async function removeComment(req, res, next) {
  try {
    // DELETE 无 body，clientId 走 query 参数
    await service.removeComment(req.params.id, req.query.clientId)
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
