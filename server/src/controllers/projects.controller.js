import * as service from '../services/project.service.js'
import { httpError } from '../utils/errors.js'

export async function listProjects(req, res, next) {
  try {
    const { page, pageSize, type, keyword } = req.query
    res.json(await service.listProjects({ page, pageSize, type, keyword }))
  } catch (err) {
    next(err)
  }
}

export async function createProject(req, res, next) {
  try {
    const { type, title, description } = req.body
    const project = await service.createProject({
      type,
      title,
      description,
      file: req.files?.file?.[0],
      cover: req.files?.cover?.[0],
    })
    res.status(201).json(project)
  } catch (err) {
    next(err)
  }
}

export async function getProject(req, res, next) {
  try {
    const project = await service.getProject(req.params.id)
    if (!project) return next(httpError(404, '项目不存在'))
    res.json(project)
  } catch (err) {
    next(err)
  }
}

export async function deleteProject(req, res, next) {
  try {
    await service.deleteProject(req.params.id)
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
