import { defineStore } from 'pinia'
import { listProjects } from '../api/project'

/**
 * 画廊 store：分页列表（无限滚动）、类型过滤、关键词搜索
 * - 每次 fetchNextPage 追加一页，服务端返回 hasMore 控制是否继续
 * - reset 用于切换过滤条件/搜索词时重置并重新拉取首页
 */
export const useGalleryStore = defineStore('gallery', {
  state: () => ({
    list: [],
    page: 0,
    pageSize: 12,
    hasMore: true,
    loading: false,
    filter: 'all',
    keyword: '',
    _epoch: 0, // 请求代际：reset 时 +1，在途旧响应直接丢弃，防串列表
  }),
  getters: {
    isEmpty: (s) => s.list.length === 0 && !s.loading,
  },
  actions: {
    /** 拉取下一页并追加到列表尾部（并发/重复调用保护：loading + hasMore + 代际） */
    async fetchNextPage() {
      if (this.loading || !this.hasMore) return
      const epoch = this._epoch
      this.loading = true
      try {
        const type = this.filter === 'all' ? undefined : this.filter
        const data = await listProjects({
          page: this.page + 1,
          pageSize: this.pageSize,
          type,
          keyword: this.keyword || undefined,
        })
        if (epoch !== this._epoch) return // 期间发生过 reset，过期响应丢弃
        this.list.push(...data.list)
        this.page = data.page
        this.hasMore = data.hasMore
      } finally {
        if (epoch === this._epoch) this.loading = false
      }
    },
    /** 重置列表并按当前过滤条件重新加载第一页（代际 +1 作废所有在途请求） */
    async reset() {
      this._epoch += 1
      this.list = []
      this.page = 0
      this.hasMore = true
      this.loading = false
      await this.fetchNextPage()
    },
    /** 从列表中移除指定项目（用于上传完成后的本地同步） */
    removeProject(id) {
      const i = this.list.findIndex((p) => p.id === id)
      if (i > -1) this.list.splice(i, 1)
    },
  },
})
