<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useViewerStore } from '../stores/viewer'
import { formatTime, formatSize } from '../utils/format'
import ImageLightbox from '../components/viewer/ImageLightbox.vue'
import ModelViewer from '../components/viewer/ModelViewer.vue'
import ViewerControls from '../components/viewer/ViewerControls.vue'
import LikeButton from '../components/interact/LikeButton.vue'
import CommentSection from '../components/interact/CommentSection.vue'

const route = useRoute()
const store = useViewerStore()

const viewerBox = ref(null)
const imageLightbox = ref(null)
const modelViewer = ref(null)
const autoRotate = ref(false)

const project = computed(() => store.project)
const isImage = computed(() => store.project?.type === 'image')
const isModel = computed(() => store.project?.type === 'model')

function load() {
  autoRotate.value = false
  store.loadProject(route.params.id)
}

function rotateImage() {
  imageLightbox.value?.rotate()
}

function fullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen?.()
  } else {
    viewerBox.value?.requestFullscreen?.()
  }
}

function toggleAutoRotate() {
  autoRotate.value = !autoRotate.value
  modelViewer.value?.setAutoRotate(autoRotate.value)
}

onMounted(load)
watch(() => route.params.id, load)
</script>

<template>
  <div class="detail">
    <!-- 加载骨架 -->
    <div v-if="store.loading" class="loading">
      <div class="skeleton viewer-skeleton" />
      <div class="skeleton text-skeleton" />
    </div>

    <div v-else-if="store.notFound" class="not-found">
      <p>😕 项目不存在或已被删除</p>
      <RouterLink to="/">← 返回画廊</RouterLink>
    </div>

    <template v-else-if="project">
      <div class="head">
        <RouterLink to="/" class="back">← 返回画廊</RouterLink>
        <h1 class="title">{{ project.title || '未命名作品' }}</h1>
        <span class="badge">{{ isImage ? '📷 图片' : '🧊 模型' }}</span>
      </div>

      <div class="layout">
        <div class="main">
          <div ref="viewerBox" class="viewer">
            <ImageLightbox
              v-if="isImage"
              ref="imageLightbox"
              :src="project.fileUrl"
              :alt="project.title"
            />
            <ModelViewer v-else-if="isModel" ref="modelViewer" :url="project.fileUrl" />
          </div>

          <div class="action-row">
            <ViewerControls
              :mode="project.type"
              :auto-rotate="autoRotate"
              @rotate="rotateImage"
              @fullscreen="fullscreen"
              @toggle-autorotate="toggleAutoRotate"
            />
            <LikeButton />
          </div>

          <CommentSection />
        </div>

        <aside class="side">
          <p class="desc">{{ project.description || '暂无描述' }}</p>
          <dl class="meta">
            <dt>文件大小</dt>
            <dd>{{ formatSize(project.fileSize) }}</dd>
            <dt>上传时间</dt>
            <dd>{{ formatTime(project.createdAt) }}</dd>
            <dt>点赞</dt>
            <dd>❤️ {{ store.likeCount }}</dd>
            <dt>评论</dt>
            <dd>💬 {{ project.commentCount }}</dd>
          </dl>
        </aside>
      </div>
    </template>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}
.back {
  font-size: 13px;
  color: var(--text-dim);
  text-decoration: none;
}
.back:hover {
  color: var(--text);
}
.title {
  font-size: 20px;
  font-weight: 700;
}
.badge {
  padding: 3px 12px;
  border-radius: 999px;
  font-size: 12px;
  color: #fff;
  background: var(--primary);
}
.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 260px;
  gap: 20px;
}
.main {
  min-width: 0;
}
.viewer {
  height: clamp(320px, 56vh, 560px);
}
.action-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.side {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.desc {
  font-size: 14px;
  line-height: 1.7;
  color: var(--text);
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 14px;
  min-height: 60px;
  white-space: pre-wrap;
  word-break: break-word;
}
.meta {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 14px;
  margin: 0;
}
.meta dt {
  font-size: 12px;
  color: var(--text-dim);
  margin-top: 10px;
}
.meta dt:first-child {
  margin-top: 0;
}
.meta dd {
  font-size: 14px;
  margin: 4px 0 0;
}
.loading {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.skeleton {
  background: linear-gradient(100deg, var(--bg-card) 40%, var(--bg-hover) 50%, var(--bg-card) 60%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
  border-radius: var(--radius);
}
.viewer-skeleton {
  height: clamp(320px, 56vh, 560px);
}
.text-skeleton {
  height: 40px;
}
.not-found {
  text-align: center;
  padding: 120px 20px;
  color: var(--text-dim);
}
.not-found p {
  margin-bottom: 16px;
  font-size: 15px;
}
@keyframes shimmer {
  to {
    background-position: -200% 0;
  }
}
@media (max-width: 860px) {
  .layout {
    grid-template-columns: 1fr;
  }
}
</style>
