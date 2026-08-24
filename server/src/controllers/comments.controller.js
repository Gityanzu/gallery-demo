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
    const { author, content } = req.body
    const comment = await service.addComment(req.params.id, { author, content })
    res.status(201).json(comment)
  } catch (err) {
    next(err)
  }
}

export async function updateComment(req, res, next) {
  try {
    const { content } = req.body
    res.json(await service.updateComment(req.params.id, { content }))
  } catch (err) {
    next(err)
  }
}

export async function removeComment(req, res, next) {
  try {
    await service.removeComment(req.params.id)
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
