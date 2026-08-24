import { ref, reactive, computed } from 'vue'
import { uploadProject } from '../api/project'

let seq = 0

/**
 * 上传队列：并发 2（避免多文件打满带宽），任务级状态/进度，
 * 支持取消（AbortController）、失败重试、移除。
 * 预检（扩展名/大小）由 UploadForm 入队前完成。
 */
export function useUploadQueue() {
  const CONCURRENCY = 2
  const queue = ref([])
  const pending = [] // 内部等待队列
  let running = 0

  const hasActive = computed(() =>
    queue.value.some((t) => t.status === 'pending' || t.status === 'uploading'),
  )
  const hasSuccess = computed(() => queue.value.some((t) => t.status === 'done'))

  function add(file, meta) {
    // reactive 包装：run() 修改 status/progress 必须走 proxy 才能触发视图更新
    const task = reactive({
      id: ++seq,
      file,
      meta: {
        ...meta,
        title: meta.title || file.name.replace(/\.[^.]+$/, ''),
      },
      status: 'pending',
      progress: 0,
      error: '',
      _ctrl: null,
    })
    queue.value.push(task)
    pending.push(task)
    pump()
    return task
  }

  function pump() {
    while (running < CONCURRENCY && pending.length) {
      const task = pending.shift()
      run(task)
    }
  }

  async function run(task) {
    running++
    task.status = 'uploading'
    task.progress = 0
    task._ctrl = new AbortController()
    try {
      const form = new FormData()
      form.append('type', task.meta.type)
      form.append('title', task.meta.title)
      form.append('description', task.meta.description || '')
      form.append('file', task.file)
      if (task.meta.cover) form.append('cover', task.meta.cover)
      await uploadProject(
        form,
        (e) => {
          if (e.total) task.progress = Math.round((e.loaded / e.total) * 100)
        },
        task._ctrl.signal,
      )
      task.status = 'done'
      task.progress = 100
    } catch (err) {
      task.status = 'error'
      task.error =
        err.code === 'ERR_CANCELED'
          ? '已取消'
          : err.response?.data?.message || err.message || '上传失败'
    } finally {
      running--
      pump()
    }
  }

  function retry(task) {
    if (task.status !== 'error') return
    task.status = 'pending'
    task.error = ''
    task.progress = 0
    pending.unshift(task)
    pump()
  }

  function remove(task) {
    if (task.status === 'uploading') task._ctrl?.abort()
    const i = queue.value.indexOf(task)
    if (i > -1) queue.value.splice(i, 1)
    const p = pending.indexOf(task)
    if (p > -1) pending.splice(p, 1)
  }

  return { queue, hasActive, hasSuccess, add, retry, remove }
}
