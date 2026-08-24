<script setup>
import { ref } from 'vue'
import { ElMessageBox } from 'element-plus'
import { useViewerStore } from '../../stores/viewer'
import { formatTime } from '../../utils/format'

const props = defineProps({ comment: { type: Object, required: true } })
const store = useViewerStore()

const editing = ref(false)
const draft = ref('')

function startEdit() {
  draft.value = props.comment.content
  editing.value = true
}
function cancelEdit() {
  editing.value = false
  draft.value = ''
}
async function save() {
  const text = draft.value.trim()
  if (!text) return
  await store.updateComment(props.comment.id, text)
  editing.value = false
}
async function remove() {
  try {
    await ElMessageBox.confirm('确定删除这条评论吗？', '删除评论', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
  } catch {
    return // 用户取消
  }
  await store.removeComment(props.comment.id)
}
</script>

<template>
  <div class="comment">
    <div class="head">
      <span class="author">{{ comment.author }}</span>
      <span class="time">{{ formatTime(comment.createdAt) }}</span>
      <div class="ops">
        <button v-if="!editing" class="op" @click="startEdit">编辑</button>
        <button v-if="!editing" class="op danger" @click="remove">删除</button>
      </div>
    </div>
    <p v-if="!editing" class="content">{{ comment.content }}</p>
    <div v-else class="editor" @keydown.esc="cancelEdit">
      <textarea
        v-model="draft"
        rows="2"
        maxlength="500"
        placeholder="修改评论…"
      />
      <div class="btns">
        <button class="save" @click="save">保存</button>
        <button @click="cancelEdit">取消</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.comment {
  padding: 12px 14px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 10px;
}
.head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}
.author {
  font-size: 13px;
  font-weight: 600;
  color: var(--primary);
}
.time {
  font-size: 12px;
  color: var(--text-dim);
}
.ops {
  margin-left: auto;
  display: flex;
  gap: 10px;
}
.op {
  border: none;
  background: transparent;
  color: var(--text-dim);
  font-size: 12px;
  cursor: pointer;
  padding: 0;
}
.op:hover {
  color: var(--text);
}
.op.danger:hover {
  color: #e5484d;
}
.content {
  font-size: 14px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
}
.editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.editor textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  color: var(--text);
  font-size: 14px;
  resize: vertical;
  outline: none;
  font-family: inherit;
}
.editor textarea:focus {
  border-color: var(--primary);
}
.btns {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}
.btns button {
  padding: 5px 14px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: transparent;
  color: var(--text-dim);
  font-size: 12px;
  cursor: pointer;
}
.btns .save {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
}
</style>
