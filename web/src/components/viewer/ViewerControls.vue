<script setup>
defineProps({
  mode: { type: String, default: 'image' }, // 'image' | 'model'
  loading: Boolean,
  progress: { type: Number, default: 0 },
  error: String,
  autoRotate: Boolean,
})
const emit = defineEmits(['rotate', 'fullscreen', 'toggle-autorotate'])
</script>

<template>
  <div class="controls">
    <div v-if="loading" class="progress">
      <div class="bar">
        <div class="fill" :style="{ width: progress + '%' }" />
      </div>
      <span class="pct">{{ progress }}%</span>
    </div>
    <p v-else-if="error" class="error">⚠️ {{ error }}</p>
    <p v-else class="hint">
      {{ mode === 'image' ? '滚轮缩放 · 拖拽平移 · 双击还原' : '拖拽旋转 · 滚轮缩放 · 右键平移' }}
    </p>
    <div class="actions">
      <button v-if="mode === 'image'" class="btn" @click="emit('rotate')">⟳ 旋转 90°</button>
      <button
        v-if="mode === 'model'"
        class="btn"
        :class="{ active: autoRotate }"
        @click="emit('toggle-autorotate')"
      >
        自动旋转
      </button>
      <button class="btn" @click="emit('fullscreen')">⛶ 全屏</button>
    </div>
  </div>
</template>

<style scoped>
.controls {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 4px;
  flex-wrap: wrap;
}
.progress {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 140px;
}
.bar {
  flex: 1;
  height: 6px;
  border-radius: 3px;
  background: var(--bg-hover);
  overflow: hidden;
}
.fill {
  height: 100%;
  border-radius: 3px;
  background: var(--primary);
  transition: width 0.15s;
}
.pct {
  font-size: 12px;
  color: var(--text-dim);
  min-width: 34px;
  text-align: right;
}
.hint {
  flex: 1;
  font-size: 12px;
  color: var(--text-dim);
}
.error {
  flex: 1;
  font-size: 13px;
  color: #e5484d;
}
.actions {
  display: flex;
  gap: 8px;
}
.btn {
  padding: 6px 14px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-card);
  color: var(--text);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}
.btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}
.btn.active {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
}
</style>
