import http from './http'

// 评论相关 API：列表 / 新增 / 修改 / 删除

/** 分页查询某项目的评论列表 */
export const listComments = (projectId, params) => http.get(`/projects/${projectId}/comments`, { params })
/** 发表评论（author 为空时后端默认“匿名”） */
export const addComment = (projectId, data) => http.post(`/projects/${projectId}/comments`, data)
/** 编辑评论内容 */
export const updateComment = (id, data) => http.put(`/comments/${id}`, data)
/** 删除评论 */
export const removeComment = (id) => http.delete(`/comments/${id}`)
