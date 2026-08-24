<script setup>
import { onMounted } from 'vue'
import { useGalleryStore } from '../stores/gallery'
import ProjectCard from '../components/gallery/ProjectCard.vue'
import InfiniteScroll from '../components/gallery/InfiniteScroll.vue'

const store = useGalleryStore()

const tabs = [
  { key: 'all', label: '全部' },
  { key: 'image', label: '📷 图片' },
  { key: 'model', label: '🧊 模型' },
]

function switchTab(key) {
  if (store.filter === key) return
  store.filter = key
  store.reset()
}

onMounted(() => store.reset())
</script>

<template>
  <div class="gallery">
    <div class="tabs">
      <button
        v-for="t in tabs"
        :key="t.key"
        class="tab"
        :class="{ active: store.filter === t.key }"
        @click="switchTab(t.key)"
      >
        {{ t.label }}
      </button>
    </div>

    <InfiniteScroll :loading="store.loading" :has-more="store.hasMore" @load="store.fetchNextPage">
      <div class="grid">
        <ProjectCard v-for="p in store.list" :key="p.id" :project="p" />
      </div>

      <!-- 首屏骨架屏 -->
      <div v-if="store.loading && store.list.length === 0" class="grid">
        <div v-for="i in 8" :key="i" class="card skeleton" />
      </div>

      <p v-else-if="store.isEmpty" class="empty">这里空空如也，去上传一个作品吧 🚀</p>
      <p v-if="!store.hasMore && store.list.length" class="end-tip">— 已经到底啦 —</p>
    </InfiniteScroll>
  </div>
</template>

<style scoped>
.tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
}
.tab {
  padding: 6px 16px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: var(--text-dim);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}
.tab:hover {
  color: var(--text);
  border-color: var(--text-dim);
}
.tab.active {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
}
.card.skeleton {
  aspect-ratio: 4 / 3;
  background: linear-gradient(100deg, var(--bg-card) 40%, var(--bg-hover) 50%, var(--bg-card) 60%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
  border-radius: var(--radius);
}
@keyframes shimmer {
  to {
    background-position: -200% 0;
  }
}
.empty {
  text-align: center;
  color: var(--text-dim);
  padding: 80px 0;
  font-size: 15px;
}
.end-tip {
  text-align: center;
  color: var(--text-dim);
  padding: 24px 0 8px;
  font-size: 13px;
}
</style>
