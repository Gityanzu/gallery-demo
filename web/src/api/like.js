import http from './http'

export const toggleLike = (projectId, clientId) => http.post(`/projects/${projectId}/like`, { clientId })
export const getLikeStatus = (projectId, clientId) =>
  http.get(`/projects/${projectId}/like/status`, { params: { clientId } })
