<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUploadQueue } from '../../composables/useUploadQueue'
import UploadItem from './UploadItem.vue'

const router = useRouter()
const { queue, hasActive, hasSuccess, add, retry, remove } = useUploadQueue()

// 类型切换时清空队列，避免混传两种类型的预检规则
const type = ref('image')
const description = ref('')

// 预检规则与后端 fileType 白名单保持一致
const RULES = {
  image: {
    exts: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
    max: 10 * 1024 * 1024,
    label: '图片（jpg/png/webp/gif ≤10MB）',
  },
  model: {
    exts: ['.glb', '.gltf', '.obj', '.stl', '.fbx'],
    max: 100 * 1024 * 1024,
    label: '模型（glb/gltf/obj/stl/fbx ≤100MB）',
  },
}

const dragging = ref(false)
const fileInput = ref(null)
const coverFile = ref(null)
const coverInput = ref(null)
const coverPreview = ref(null)

function extOf(name) {
  const i = name.lastIndexOf('.')
  return i === -1 ? '' : name.slice(i).toLowerCase()
}

// 预检：扩展名 + 大小，不合法直接拦截并提示（后端仍会二次校验）
function addFiles(files) {
  const rule = RULES[type.value]
  const errors = []
  const ok = []
  for (const f of files) {
    if (!rule.exts.includes(extOf(f.name))) {
      errors.push(`「${f.name}」格式不支持`)
    } else if (f.size > rule.max) {
      errors.push(`「${f.name}」超出大小限制`)
    } else {
      ok.push(f)
    }
  }
  if (errors.length) ElMessage.warning(errors.slice(0, 3).join('；'))
  ok.forEach((f, i) =>
    add(f, {
      type: type.value,
      description: description.value,
      cover: i === 0 ? coverFile.value : null, // 封面只作用于首个文件
    }),
  )
  if (ok.length) {
    coverFile.value = null
    if (coverPreview.value) URL.revokeObjectURL(coverPreview.value) // 释放预览 Blob URL
    coverPreview.value = null
  }
}

function onSelect(e) {
  addFiles(Array.from(e.target.files || []))
  e.target.value = '' // 允许重复选择同一文件
}

function onDrop(e) {
  dragging.value = false
  addFiles(Array.from(e.dataTransfer.files || []))
}

function onCoverSelect(e) {
  const f = e.target.files?.[0]
  if (!f) return
  if (!['.jpg', '.jpeg', '.png', '.webp'].includes(extOf(f.name)) || f.size > 5 * 1024 * 1024) {
    ElMessage.warning('封面仅支持 jpg/png/webp ≤5MB')
    return
  }
  if (coverPreview.value) URL.revokeObjectURL(coverPreview.value) // 替换封面时释放旧预览
  coverFile.value = f
  coverPreview.value = URL.createObjectURL(f)
}

function switchType(t) {
  if (t === type.value) return
  if (queue.value.length && !hasActive.value) {
    queue.value = [] // 清空已完成队列
  }
  type.value = t
}

// 全部任务结束后统一收尾：有成功项 → 回画廊首屏回显
watch(
  () => queue.value.map((t) => `${t.id}:${t.status}`).join('|'),
  (s) => {
    if (!s || queue.value.length === 0) return
    if (queue.value.some((t) => t.status === 'pending' || t.status === 'uploading')) return
    if (hasSuccess.value) {
      ElMessage.success('上传成功')
      setTimeout(() => router.push('/'), 600)
    } else {
      ElMessage.warning('上传失败，可点击重试')
    }
  },
)

// 离开页面时释放封面预览 Blob URL，避免内存泄漏
onBeforeUnmount(() => {
  if (coverPreview.value) URL.revokeObjectURL(coverPreview.value)
})
</script>

<template>
  <div class="upload-form">
    <!-- 类型选择 -->
    <div class="type-tabs">
      <button
        v-for="t in ['image', 'model']"
        :key="t"
        class="type-tab"
        :class="{ active: type === t }"
        @click="switchType(t)"
      >
        {{ t === 'image' ? '📷 图片' : '🧊 模型' }}
      </button>
      <span class="rule">{{ RULES[type].label }}</span>
    </div>

    <!-- 拖拽 / 选择 -->
    <div
      class="dropzone"
      :class="{ dragging }"
      @click="fileInput.click()"
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
    >
      <input ref="fileInput" type="file" multiple hidden @change="onSelect" />
      <p class="icon">📤</p>
      <p class="main">拖拽文件到此处，或点击选择</p>
      <p class="sub">可多选，自动排队上传（并发 2）</p>
    </div>

    <!-- 可选元信息 -->
    <div class="meta">
      <label class="field">
        <span>描述（可选）</span>
        <input v-model="description" class="input" placeholder="给这批作品加一句介绍" />
      </label>
      <label v-if="type === 'model' && queue.length === 0" class="field cover-field">
        <span>封面（可选）</span>
        <div class="cover-box" @click="coverInput.click()">
          <img v-if="coverPreview" :src="coverPreview" alt="封面预览" />
          <span v-else>＋ 选择封面图片</span>
          <input ref="coverInput" type="file" accept="image/*" hidden @change="onCoverSelect" />
        </div>
      </label>
    </div>

    <!-- 队列 -->
    <div v-if="queue.length" class="queue">
      <UploadItem v-for="t in queue" :key="t.id" :task="t" @retry="retry" @remove="remove" />
    </div>
  </div>
</template>

<style scoped>
.upload-form {
  max-width: 720px;
  margin: 0 auto;
}
.type-tabs {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}
.type-tab {
  padding: 7px 18px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: var(--text-dim);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}
.type-tab.active {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
}
.rule {
  font-size: 12px;
  color: var(--text-dim);
}
.dropzone {
  border: 2px dashed var(--border);
  border-radius: var(--radius);
  padding: 48px 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s;
}
.dropzone:hover,
.dropzone.dragging {
  border-color: var(--primary);
  background: rgba(79, 140, 255, 0.06);
}
.dropzone .icon {
  font-size: 40px;
  margin-bottom: 10px;
}
.dropzone .main {
  font-size: 15px;
  color: var(--text);
}
.dropzone .sub {
  margin-top: 6px;
  font-size: 12px;
  color: var(--text-dim);
}
.meta {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin: 18px 0;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: var(--text-dim);
}
.input {
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-card);
  color: var(--text);
  font-size: 14px;
  outline: none;
}
.input:focus {
  border-color: var(--primary);
}
.cover-box {
  width: 120px;
  height: 90px;
  border: 1px dashed var(--border);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: var(--text-dim);
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.2s;
}
.cover-box:hover {
  border-color: var(--primary);
}
.cover-box img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.queue {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
</style>
