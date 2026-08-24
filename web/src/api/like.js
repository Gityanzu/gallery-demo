import http from './http'

// 点赞相关 API：切换（幂等） / 查询当前用户点赞状态

/** 切换点赞：服务端按 clientId 幂等处理（INSERT ON CONFLICT），返回 { liked, likeCount } */
export const toggleLike = (projectId, clientId) => http.post(`/projects/${projectId}/like`, { clientId })
/** 查询当前访客（clientId）是否已点赞，返回 { liked } */
export const getLikeStatus = (projectId, clientId) =>
  http.get(`/projects/${projectId}/like/status`, { params: { clientId } })
