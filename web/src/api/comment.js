import http from './http'

export const listComments = (projectId, params) => http.get(`/projects/${projectId}/comments`, { params })
export const addComment = (projectId, data) => http.post(`/projects/${projectId}/comments`, data)
export const updateComment = (id, data) => http.put(`/comments/${id}`, data)
export const removeComment = (id) => http.delete(`/comments/${id}`)
