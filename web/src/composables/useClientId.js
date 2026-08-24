/** 匿名用户 ID：首次访问生成并持久化（点赞去重依据） */
export function useClientId() {
  let id = localStorage.getItem('gallery-client-id')
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem('gallery-client-id', id)
  }
  return id
}
