<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({ url: String })

const container = ref(null)
const loading = ref(true)
const progress = ref(0)
const error = ref('')
const autoRotate = ref(false)

let THREE = null
let renderer = null
let scene = null
let camera = null
let controls = null
let resizeObserver = null
let rafId = null
let disposed = false
let initing = false
let dracoLoader = null // Draco 解码器（压缩 GLB 需要），dispose 时一并释放

function extOf(url) {
  const clean = url.split('?')[0]
  const i = clean.lastIndexOf('.')
  return i === -1 ? '' : clean.slice(i).toLowerCase()
}

// 扩展名 → Loader 模块（全部动态 import，three 仅在进入模型详情时加载）
function loaderModule(ext) {
  switch (ext) {
    case '.glb':
    case '.gltf':
      return import('three/examples/jsm/loaders/GLTFLoader.js')
    case '.obj':
      return import('three/examples/jsm/loaders/OBJLoader.js')
    case '.stl':
      return import('three/examples/jsm/loaders/STLLoader.js')
    case '.fbx':
      return import('three/examples/jsm/loaders/FBXLoader.js')
    default:
      throw new Error(`不支持的模型格式：${ext || '未知'}`)
  }
}

async function loadModel(mod) {
  // three 0.185 的 Loader 均为命名导出（GLTFLoader/OBJLoader/...），无 default
  const LoaderCtor = mod.GLTFLoader || mod.OBJLoader || mod.STLLoader || mod.FBXLoader || mod.default
  if (!LoaderCtor) return Promise.reject(new Error('模型加载器未找到'))
  // 压缩 GLB（KHR_draco_mesh_compression）必须接入 DRACOLoader，decoder 自托管在 /draco/
  if (mod.GLTFLoader) {
    const dm = await import('three/examples/jsm/loaders/DRACOLoader.js')
    dracoLoader = new dm.DRACOLoader()
    dracoLoader.setDecoderPath('/draco/')
  }
  return new Promise((resolve, reject) => {
    const loader = new LoaderCtor()
    if (dracoLoader && loader.setDRACOLoader) loader.setDRACOLoader(dracoLoader)
    loader.load(
      props.url,
      (obj) => {
        // GLTF 返回 gltf 对象（含 scene），其余 Loader 直接返回 Object3D
        scene.add(obj.scene || obj)
        fitToView(obj.scene || obj)
        resolve()
      },
      (e) => {
        if (e.total) progress.value = Math.round((e.loaded / e.total) * 100)
      },
      (err) => reject(new Error(err?.message || '模型加载失败')),
    )
  })
}

// Box3 包围盒 → 模型居中 + 相机距离适配，保证任意尺寸模型完整入镜
function fitToView(model) {
  const box = new THREE.Box3().setFromObject(model)
  const center = box.getCenter(new THREE.Vector3())
  model.position.sub(center)
  const size = box.getSize(new THREE.Vector3())
  const dist = size.length() / (2 * Math.tan((camera.fov * Math.PI) / 360))
  camera.position.set(dist, dist * 0.6, dist).add(model.position)
  camera.near = Math.max(dist / 100, 0.01)
  camera.far = dist * 100
  controls.target.copy(model.position)
  camera.lookAt(model.position)
  controls.update()
}

function onRender() {
  if (!disposed) renderer.render(scene, camera)
}

function animate() {
  if (disposed) return
  if (autoRotate.value) {
    controls.autoRotate = true
    controls.update() // 触发 change → onRender
    rafId = requestAnimationFrame(animate)
  } else {
    controls.autoRotate = false
    rafId = null
  }
}

function setAutoRotate(v) {
  autoRotate.value = v
  if (v) animate()
  else if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = null
    controls.autoRotate = false
  }
}

// 供父组件控制旋转与重试
defineExpose({ setAutoRotate, retry })

// 释放场景内所有 geometry / material / texture，防 WebGL 上下文泄漏
function disposeScene() {
  dracoLoader?.dispose()
  dracoLoader = null
  scene?.traverse((o) => {
    o.geometry?.dispose?.()
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
    mats.forEach((m) => {
      for (const key of Object.keys(m)) {
        if (m[key]?.isTexture) m[key].dispose()
      }
      m.dispose?.()
    })
  })
  controls?.dispose()
  renderer?.dispose()
  renderer?.forceContextLoss?.()
  renderer?.domElement?.remove()
  renderer = null
}

// 不依赖 three 内部 API 的 WebGL 可用性检测（three 0.185 已移除 WebGL.isWebGLAvailable）
function isWebGLAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

async function init() {
  if (disposed || initing) return
  initing = true
  loading.value = true
  progress.value = 0
  error.value = ''
  try {
    const [three, { OrbitControls }, mod] = await Promise.all([
      import('three'),
      import('three/examples/jsm/controls/OrbitControls.js'),
      loaderModule(extOf(props.url)),
    ])
    if (disposed) return // 加载期间组件已卸载，直接放弃
    THREE = three
    if (!isWebGLAvailable()) {
      error.value = '当前浏览器不支持 WebGL，无法预览模型'
      return
    }
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)) // 限制 DPR，防高 DPI 卡顿
    renderer.outputColorSpace = THREE.SRGBColorSpace
    if (disposed) {
      disposeScene() // 卸载后才创建的上下文立即释放，防 WebGL 上下文泄漏
      return
    }
    container.value.appendChild(renderer.domElement)

    scene = new THREE.Scene()
    scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.2))
    const dir = new THREE.DirectionalLight(0xffffff, 2)
    dir.position.set(5, 10, 7)
    scene.add(dir)

    camera = new THREE.PerspectiveCamera(45, 1, 0.1, 2000)
    controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.addEventListener('change', onRender)

    resizeObserver = new ResizeObserver(onResize)
    resizeObserver.observe(container.value)
    onResize()

    await loadModel(mod)
    if (disposed) return
    onRender()
  } catch (e) {
    // 无论是否已卸载都先清理已创建资源（卸载后 renderer 已创建时靠此处释放）
    disposeScene()
    if (!disposed) {
      error.value = e.message || '模型加载失败'
    }
  } finally {
    initing = false
    if (!disposed) loading.value = false
  }
}

function onResize() {
  if (!camera || !renderer) return
  const w = container.value.clientWidth || 1
  const h = container.value.clientHeight || 1
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
}

function retry() {
  disposeScene()
  init()
}

onMounted(init)
onBeforeUnmount(() => {
  disposed = true
  if (rafId) cancelAnimationFrame(rafId)
  resizeObserver?.disconnect()
  disposeScene()
})
</script>

<template>
  <div class="model-viewer">
    <div ref="container" class="canvas-box" />
    <div v-if="loading && !error" class="overlay">
      <span class="spinner" />
      <p>模型加载中…</p>
    </div>
    <div v-if="error" class="overlay error-box">
      <p class="msg">{{ error }}</p>
      <button class="retry" @click="retry">重试</button>
    </div>
  </div>
</template>

<style scoped>
.model-viewer {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 320px;
  background: var(--bg-card);
  border-radius: var(--radius);
  overflow: hidden;
}
.canvas-box {
  width: 100%;
  height: 100%;
}
.canvas-box :deep(canvas) {
  display: block;
}
.overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: rgba(15, 17, 21, 0.7);
  color: var(--text-dim);
  font-size: 13px;
}
.spinner {
  width: 28px;
  height: 28px;
  border: 3px solid var(--border);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
.error-box .msg {
  max-width: 80%;
  text-align: center;
}
.retry {
  padding: 6px 18px;
  border: none;
  border-radius: 8px;
  background: var(--primary);
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
