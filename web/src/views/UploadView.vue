<script setup>
// 上传页：类型 Tab（图片/模型）+ 拖拽/选择区 + 上传队列，全部由 UploadForm 承载
import UploadForm from '../components/upload/UploadForm.vue'
</script>

<template>
  <div class="upload-page">
    <h2 class="page-title">上传作品</h2>
    <UploadForm />
  </div>
</template>

<style scoped>
.page-title {
  font-size: 20px;
  font-weight: 700;
  margin-bottom: 20px;
}
</style>
