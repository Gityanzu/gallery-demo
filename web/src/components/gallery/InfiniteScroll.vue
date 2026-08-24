<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  loading: Boolean,
  hasMore: { type: Boolean, default: true },
})
const emit = defineEmits(['load'])

const sentinel = ref(null)
let observer = null

onMounted(() => {
  // 哨兵进入视口（提前 200px）即触发加载下一页
  observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && !props.loading && props.hasMore) {
        emit('load')
      }
    },
    { rootMargin: '200px' },
  )
  observer.observe(sentinel.value)
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div class="infinite-scroll">
    <slot />
    <div ref="sentinel" class="sentinel">
      <span v-if="loading" class="loader" />
    </div>
  </div>
</template>

<style scoped>
.sentinel {
  height: 1px;
}
.loader {
  display: block;
  width: 24px;
  height: 24px;
  margin: 20px auto;
  border: 3px solid var(--border);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
