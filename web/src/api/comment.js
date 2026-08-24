import http from './http'

// 评论相关 API：列表 / 新增 / 修改 / 删除

/** 分页查询某项目的评论列表 */
export const listComments = (projectId, params) => http.get(`/projects/${projectId}/comments`, { params })
/** 发表评论（clientId 为匿名身份，编辑/删除时需匹配归属） */
export const addComment = (projectId, data) => http.post(`/projects/${projectId}/comments`, data)
/** 编辑评论内容（需携带创建时的 clientId） */
export const updateComment = (id, data) => http.put(`/comments/${id}`, data)
/** 删除评论（DELETE 无 body，clientId 走 query 参数） */
export const removeComment = (id, clientId) => http.delete(`/comments/${id}`, { params: { clientId } })
