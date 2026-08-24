import * as service from '../services/project.service.js'

export async function listProjects(req, res, next) {
  try {
    const { page, pageSize, type, keyword } = req.query
    res.json(await service.listProjects({ page, pageSize, type, keyword }))
  } catch (err) {
    next(err)
  }
}
