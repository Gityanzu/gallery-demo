import { defineStore } from 'pinia'
import { listProjects } from '../api/project'

export const useGalleryStore = defineStore('gallery', {
  state: () => ({
    list: [],
    page: 0,
    pageSize: 12,
    hasMore: true,
    loading: false,
    filter: 'all',
    keyword: '',
  }),
  getters: {
    isEmpty: (s) => s.list.length === 0 && !s.loading,
  },
  actions: {
    async fetchNextPage() {
      if (this.loading || !this.hasMore) return
      this.loading = true
      try {
        const type = this.filter === 'all' ? undefined : this.filter
        const data = await listProjects({
          page: this.page + 1,
          pageSize: this.pageSize,
          type,
          keyword: this.keyword || undefined,
        })
        this.list.push(...data.list)
        this.page = data.page
        this.hasMore = data.hasMore
      } finally {
        this.loading = false
      }
    },
    async reset() {
      this.list = []
      this.page = 0
      this.hasMore = true
      await this.fetchNextPage()
    },
    removeProject(id) {
      const i = this.list.findIndex((p) => p.id === id)
      if (i > -1) this.list.splice(i, 1)
    },
  },
})
