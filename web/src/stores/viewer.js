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
    _loadSeq: 0, // 加载代际：连续进入不同详情页时作废旧加载的响应
  }),
  actions: {
    // 进入详情页：并行拉取详情 + 评论第一页 + 点赞态
    async loadProject(id) {
      const seq = ++this._loadSeq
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
        if (seq !== this._loadSeq) return // 已被更新的加载取代，丢弃过期响应
        this.project = project
        this.liked = status.liked
        this.likeCount = project.likeCount
        await this.fetchComments(id, 1)
      } catch (e) {
        if (e.response?.status === 404) this.notFound = true
      } finally {
        if (seq === this._loadSeq) this.loading = false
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

    // 点赞 toggle：乐观 ±1，失败回滚；响应/回滚均校验项目归属，防过期响应污染
    async toggleLike() {
      if (this.toggling || !this.project) return
      const pid = this.project.id
      this.toggling = true
      const prev = { liked: this.liked, likeCount: this.likeCount }
      this.liked = !this.liked
      this.likeCount += this.liked ? 1 : -1
      try {
        const res = await toggleLike(pid, useClientId())
        if (this.project?.id !== pid) return // 已切换到其他项目，丢弃响应
        this.liked = res.liked
        this.likeCount = res.likeCount
        this.project.likeCount = res.likeCount
      } catch {
        if (this.project?.id !== pid) return
        this.liked = prev.liked
        this.likeCount = prev.likeCount
      } finally {
        if (this.project?.id === pid) this.toggling = false
      }
    },

    async addComment(content, author) {
      const pid = this.project.id
      const c = await addComment(pid, { content, author, clientId: useClientId() })
      if (this.project?.id !== pid) return null
      this.comments.unshift(c)
      this.project.commentCount += 1
      return c
    },

    async updateComment(id, content) {
      const pid = this.project.id
      const c = await updateComment(id, { content, clientId: useClientId() })
      if (this.project?.id !== pid) return
      const i = this.comments.findIndex((x) => x.id === id)
      if (i > -1) this.comments[i] = c
    },

    async removeComment(id) {
      const pid = this.project.id
      await removeComment(id, useClientId())
      if (this.project?.id !== pid) return
      const i = this.comments.findIndex((x) => x.id === id)
      if (i > -1) this.comments.splice(i, 1)
      this.project.commentCount = Math.max(0, this.project.commentCount - 1)
    },
  },
})
