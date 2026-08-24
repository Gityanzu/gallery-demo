import http from './http'

export const listProjects = (params) => http.get('/projects', { params })
export const getProject = (id) => http.get(`/projects/${id}`)
export const uploadProject = (formData, onProgress) =>
  http.post('/projects', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: onProgress,
  })
export const deleteProject = (id) => http.delete(`/projects/${id}`)
