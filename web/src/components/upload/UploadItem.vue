<script setup>
defineProps({ task: { type: Object, required: true } })
const emit = defineEmits(['retry', 'remove'])

const STATUS_TEXT = {
  pending: '等待中',
  uploading: '上传中',
  done: '已完成',
  error: '失败',
}
const TYPE_ICON = { image: '📷', model: '🧊' }

function formatSize(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)}MB`
  return `${Math.max(1, Math.round(bytes / 1024))}KB`
}
</script>

<template>
  <div class="item" :class="task.status">
    <div class="row">
      <span class="type">{{ TYPE_ICON[task.meta.type] }}</span>
      <span class="name" :title="task.file.name">{{ task.file.name }}</span>
      <span class="size">{{ formatSize(task.file.size) }}</span>
      <span class="status" :class="task.status">
        {{ task.status === 'uploading' ? `${task.progress}%` : STATUS_TEXT[task.status] }}
      </span>
      <button v-if="task.status === 'error'" class="btn" @click="emit('retry', task)">
        重试
      </button>
      <button class="btn ghost" @click="emit('remove', task)">移除</button>
    </div>
    <div class="bar">
      <div class="fill" :style="{ width: task.progress + '%' }" />
    </div>
    <p v-if="task.status === 'error'" class="hint error">{{ task.error }}</p>
  </div>
</template>

<style scoped>
.item {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 12px 14px;
}
.item.error {
  border-color: #e5484d;
}
.row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.type {
  font-size: 14px;
}
.name {
  flex: 1;
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.size {
  font-size: 12px;
  color: var(--text-dim);
}
.status {
  font-size: 12px;
  min-width: 48px;
  text-align: right;
}
.status.done {
  color: #46a758;
}
.status.error {
  color: #e5484d;
}
.btn {
  padding: 4px 12px;
  border: none;
  border-radius: 6px;
  background: var(--primary);
  color: #fff;
  font-size: 12px;
  cursor: pointer;
}
.btn.ghost {
  background: transparent;
  border: 1px solid var(--border);
  color: var(--text-dim);
}
.btn.ghost:hover {
  color: var(--text);
}
.bar {
  height: 6px;
  border-radius: 3px;
  background: var(--bg-hover);
  overflow: hidden;
}
.fill {
  height: 100%;
  border-radius: 3px;
  background: var(--primary);
  transition: width 0.2s;
}
.hint {
  margin-top: 8px;
  font-size: 12px;
  color: var(--text-dim);
}
.hint.error {
  color: #e5484d;
}
</style>
