<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({ src: String, alt: String })

const loaded = ref(false)
const el = ref(null)
let observer = null

onMounted(() => {
  // 进入视口（提前 200px）才开始加载，避免一次性请求全部图片
  observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        const img = new Image()
        img.onload = () => {
          loaded.value = true
        }
        img.src = props.src
        observer.disconnect()
      }
    },
    { rootMargin: '200px' },
  )
  observer.observe(el.value)
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div ref="el" class="lazy-img">
    <img v-if="loaded" :src="src" :alt="alt" loading="lazy" decoding="async" />
    <div v-else class="placeholder" />
  </div>
</template>

<style scoped>
.lazy-img {
  aspect-ratio: 4 / 3;
  background: var(--bg-hover);
}
.lazy-img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.placeholder {
  width: 100%;
  height: 100%;
}
</style>
