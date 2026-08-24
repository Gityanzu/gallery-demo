<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({ src: String, alt: String })

const scale = ref(1)
const rot = ref(0)
const x = ref(0)
const y = ref(0)
const loaded = ref(false)
const container = ref(null)

let dragging = false
let startX = 0
let startY = 0
let startTx = 0
let startTy = 0

// 滚轮缩放（0.5x ~ 4x），以光标为锚点
function onWheel(e) {
  e.preventDefault()
  const factor = e.deltaY > 0 ? 0.9 : 1.1
  scale.value = Math.min(4, Math.max(0.5, scale.value * factor))
}

function onPointerDown(e) {
  dragging = true
  startX = e.clientX
  startY = e.clientY
  startTx = x.value
  startTy = y.value
  e.currentTarget.setPointerCapture?.(e.pointerId)
}
function onPointerMove(e) {
  if (!dragging) return
  x.value = startTx + (e.clientX - startX)
  y.value = startTy + (e.clientY - startY)
}
function onPointerUp() {
  dragging = false
}

function rotate() {
  rot.value = (rot.value + 90) % 360
}
function reset() {
  scale.value = 1
  rot.value = 0
  x.value = 0
  y.value = 0
}
function onImgLoad() {
  loaded.value = true
}

// 供外部控制条调用旋转
defineExpose({ rotate })

onMounted(() => {
  // 阻止浏览器默认的页面滚动缩放
  container.value?.addEventListener('wheel', onWheel, { passive: false })
})
onBeforeUnmount(() => {
  container.value?.removeEventListener('wheel', onWheel)
})
</script>

<template>
  <div
    ref="container"
    class="lightbox"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointerleave="onPointerUp"
    @dblclick="reset"
  >
    <img
      :src="src"
      :alt="alt"
      class="stage"
      :class="{ hidden: !loaded }"
      draggable="false"
      decoding="async"
      :style="{
        transform: `translate(${x}px, ${y}px) scale(${scale}) rotate(${rot}deg)`,
      }"
      @load="onImgLoad"
    />
    <div v-if="!loaded" class="skeleton" />
  </div>
</template>

<style scoped>
.lightbox {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--bg-card);
  border-radius: var(--radius);
  touch-action: none;
  user-select: none;
  cursor: grab;
}
.lightbox:active {
  cursor: grabbing;
}
.stage {
  position: absolute;
  inset: 0;
  margin: auto;
  max-width: 90%;
  max-height: 90%;
  object-fit: contain;
  transition: transform 0.05s linear;
  will-change: transform;
}
.stage.hidden {
  opacity: 0;
}
.skeleton {
  position: absolute;
  inset: 0;
  background: linear-gradient(100deg, var(--bg-card) 40%, var(--bg-hover) 50%, var(--bg-card) 60%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
}
@keyframes shimmer {
  to {
    background-position: -200% 0;
  }
}
</style>
