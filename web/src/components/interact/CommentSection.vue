<script setup>
// 评论区：昵称 + 内容表单提交，列表渲染（行内编辑/删除在 CommentItem），分页加载更多
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useViewerStore } from '../../stores/viewer'
import CommentItem from './CommentItem.vue'

const store = useViewerStore()
const content = ref('')
const author = ref('')
const submitting = ref(false)

/** 提交评论：空内容拦截，成功后清空输入框（乐观更新由 store 处理） */
async function submit() {
  const text = content.value.trim()
  if (!text) {
    ElMessage.warning('评论内容不能为空')
    return
  }
  submitting.value = true
  try {
    await store.addComment(text, author.value.trim())
    content.value = ''
    ElMessage.success('评论成功')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section class="comment-section">
    <h3 class="title">💬 评论（{{ store.project?.commentCount ?? store.comments.length }}）</h3>

    <div class="editor">
      <input
        v-model="author"
        class="author-input"
        placeholder="昵称（可选，默认匿名）"
        maxlength="20"
      />
      <textarea
        v-model="content"
        rows="3"
        placeholder="说点什么吧…（500 字以内）"
        maxlength="500"
      />
      <button class="submit" :disabled="submitting" @click="submit">
        {{ submitting ? '提交中…' : '发表评论' }}
      </button>
    </div>

    <div v-if="store.comments.length" class="list">
      <CommentItem v-for="c in store.comments" :key="c.id" :comment="c" />
    </div>
    <p v-else class="empty">还没有评论，来抢沙发 🛋️</p>

    <button
      v-if="store.commentHasMore"
      class="more"
      :disabled="store.commentLoading"
      @click="store.loadMoreComments"
    >
      {{ store.commentLoading ? '加载中…' : '加载更多评论' }}
    </button>
  </section>
</template>

<style scoped>
.comment-section {
  margin-top: 20px;
}
.title {
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 12px;
}
.editor {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  margin-bottom: 14px;
}
.author-input,
.editor textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  color: var(--text);
  font-size: 14px;
  outline: none;
  font-family: inherit;
}
.author-input {
  max-width: 240px;
}
.editor textarea {
  resize: vertical;
}
.author-input:focus,
.editor textarea:focus {
  border-color: var(--primary);
}
.submit {
  align-self: flex-end;
  padding: 8px 20px;
  border: none;
  border-radius: 8px;
  background: var(--primary);
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}
.submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.empty {
  text-align: center;
  color: var(--text-dim);
  font-size: 13px;
  padding: 20px 0;
}
.more {
  display: block;
  margin: 14px auto 0;
  padding: 6px 18px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: var(--text-dim);
  font-size: 13px;
  cursor: pointer;
}
.more:hover {
  color: var(--text);
  border-color: var(--text-dim);
}
</style>
