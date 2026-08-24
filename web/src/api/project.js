import http from './http'

export const listProjects = (params) => http.get('/projects', { params })
export const getProject = (id) => http.get(`/projects/${id}`)
export const uploadProject = (formData, onProgress, signal) =>
  http.post('/projects', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: onProgress,
    signal,
    silent: true, // 上传错误在队列内展示，不弹全局 toast
  })
export const deleteProject = (id) => http.delete(`/projects/${id}`)
