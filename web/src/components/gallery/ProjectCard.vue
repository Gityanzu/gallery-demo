<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import LazyImage from './LazyImage.vue'

const props = defineProps({ project: { type: Object, required: true } })
const router = useRouter()

const cover = computed(() => props.project.thumbUrl || props.project.coverUrl)
const isImage = computed(() => props.project.type === 'image')
const typeLabel = computed(() => (isImage.value ? '📷 图片' : '🧊 模型'))
const typeColor = computed(() =>
  isImage.value ? 'var(--primary)' : '#a78bfa',
)

function formatTime(iso) {
  const d = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function formatSize(bytes) {
  if (bytes == null) return ''
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)}MB`
  return `${Math.max(1, Math.round(bytes / 1024))}KB`
}

function open() {
  router.push(`/view/${props.project.id}`)
}
</script>

<template>
  <article class="card" @click="open">
    <div class="cover">
      <LazyImage v-if="cover" :src="cover" :alt="project.title" />
      <div v-else class="no-cover">🧊</div>
      <span class="badge" :style="{ background: typeColor }">{{ typeLabel }}</span>
    </div>
    <div class="body">
      <h3 class="title" :title="project.title">{{ project.title || '未命名作品' }}</h3>
      <p class="meta">
        <span>💬 {{ project.commentCount }}</span>
        <span>❤️ {{ project.likeCount }}</span>
        <span>{{ formatSize(project.fileSize) }}</span>
        <span>{{ formatTime(project.createdAt) }}</span>
      </p>
    </div>
  </article>
</template>

<style scoped>
.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.2s, border-color 0.2s, box-shadow 0.2s;
}
.card:hover {
  transform: translateY(-3px);
  border-color: var(--primary);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
}
.cover {
  position: relative;
}
.no-cover {
  aspect-ratio: 4 / 3;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48px;
  background: var(--bg-hover);
}
.badge {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  color: #fff;
}
.body {
  padding: 12px 14px 14px;
}
.title {
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 8px;
}
.meta {
  display: flex;
  gap: 12px;
  font-size: 12px;
  color: var(--text-dim);
}
</style>
