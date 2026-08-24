import { defineStore } from 'pinia'
import { getProject } from '../api/project'
import { listComments, addComment, updateComment, removeComment } from '../api/comment'
import { toggleLike, getLikeStatus } from '../api/like'
import { useClientId } from '../composables/useClientId'

/**
 * 详情页状态：项目 + 评论分页 + 点赞态。
 * 评论/点赞均乐观更新（先改本地再发请求，失败回滚），交互零等待。
 */
export const useViewerStore = defineStore('viewer', {
  state: () => ({
    project: null,
    loading: false,
    notFound: false,
    comments: [],
    commentPage: 0,
    commentHasMore: true,
    commentLoading: false,
    liked: false,
    likeCount: 0,
    toggling: false,
  }),
  actions: {
    // 进入详情页：并行拉取详情 + 评论第一页 + 点赞态
    async loadProject(id) {
      this.loading = true
      this.notFound = false
      this.comments = []
      this.commentPage = 0
      this.commentHasMore = true
      try {
        const clientId = useClientId()
        const [project, status] = await Promise.all([
          getProject(id),
          getLikeStatus(id, clientId).catch(() => ({ liked: false })),
        ])
        this.project = project
        this.liked = status.liked
        this.likeCount = project.likeCount
        await this.fetchComments(id, 1)
      } catch (e) {
        if (e.response?.status === 404) this.notFound = true
      } finally {
        this.loading = false
      }
    },

    async fetchComments(id, page) {
      const data = await listComments(id, { page, pageSize: 20 })
      if (page === 1) this.comments = data.list
      else this.comments.push(...data.list)
      this.commentPage = data.page
      this.commentHasMore = data.hasMore
    },

    async loadMoreComments() {
      if (this.commentLoading || !this.commentHasMore) return
      this.commentLoading = true
      try {
        await this.fetchComments(this.project.id, this.commentPage + 1)
      } finally {
        this.commentLoading = false
      }
    },

    // 点赞 toggle：乐观 ±1，失败回滚；与后端计数对齐
    async toggleLike() {
      if (this.toggling || !this.project) return
      this.toggling = true
      const prev = { liked: this.liked, likeCount: this.likeCount }
      this.liked = !this.liked
      this.likeCount += this.liked ? 1 : -1
      try {
        const res = await toggleLike(this.project.id, useClientId())
        this.liked = res.liked
        this.likeCount = res.likeCount
        this.project.likeCount = res.likeCount
      } catch {
        this.liked = prev.liked
        this.likeCount = prev.likeCount
      } finally {
        this.toggling = false
      }
    },

    async addComment(content, author) {
      const c = await addComment(this.project.id, { content, author })
      this.comments.unshift(c)
      this.project.commentCount += 1
      return c
    },

    async updateComment(id, content) {
      const c = await updateComment(id, { content })
      const i = this.comments.findIndex((x) => x.id === id)
      if (i > -1) this.comments[i] = c
    },

    async removeComment(id) {
      await removeComment(id)
      const i = this.comments.findIndex((x) => x.id === id)
      if (i > -1) this.comments.splice(i, 1)
      this.project.commentCount = Math.max(0, this.project.commentCount - 1)
    },
  },
})
