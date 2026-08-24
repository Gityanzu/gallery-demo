<script setup>
// 点赞按钮：直接驱动 viewer store 的 toggleLike（乐观更新 + 失败回滚），禁用态防连点
import { useViewerStore } from '../../stores/viewer'

const store = useViewerStore()
</script>

<template>
  <button
    class="like"
    :class="{ liked: store.liked }"
    :disabled="store.toggling"
    @click="store.toggleLike"
  >
    <span class="heart">{{ store.liked ? '❤️' : '🤍' }}</span>
    <span class="count">{{ store.likeCount }}</span>
    <span class="label">{{ store.liked ? '已点赞' : '点赞' }}</span>
  </button>
</template>

<style scoped>
.like {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 18px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--bg-card);
  color: var(--text);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}
.like:hover {
  border-color: #e5484d;
}
.like.liked {
  border-color: #e5484d;
  background: rgba(229, 72, 77, 0.12);
  color: #ff8a8e;
}
.like:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.heart {
  font-size: 16px;
  transition: transform 0.2s;
}
.liked .heart {
  animation: pop 0.25s ease;
}
.count {
  font-weight: 700;
  min-width: 14px;
}
.label {
  font-size: 13px;
  color: var(--text-dim);
}
.liked .label {
  color: inherit;
}
@keyframes pop {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.35);
  }
  100% {
    transform: scale(1);
  }
}
</style>
