<script setup>
// 应用根组件：顶部导航（画廊 / 上传）+ 路由出口，全局布局与样式变量在 styles/main.css
</script>

<template>
  <div class="app">
    <header class="topbar">
      <RouterLink to="/" class="brand">🎨 Gallery 展示系统</RouterLink>
      <nav class="nav">
        <RouterLink to="/" class="nav-link">画廊</RouterLink>
        <RouterLink to="/upload" class="nav-link nav-upload">＋ 上传</RouterLink>
      </nav>
    </header>
    <main class="content">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.topbar {
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  height: 56px;
  background: rgba(15, 17, 21, 0.85);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
}
.brand {
  font-size: 17px;
  font-weight: 700;
  color: var(--text);
  text-decoration: none;
}
.nav {
  display: flex;
  align-items: center;
  gap: 16px;
}
.nav-link {
  color: var(--text-dim);
  text-decoration: none;
  font-size: 14px;
  transition: color 0.2s;
}
.nav-link:hover {
  color: var(--text);
}
.nav-upload {
  padding: 6px 14px;
  border-radius: 8px;
  background: var(--primary);
  color: #fff;
}
.nav-upload:hover {
  color: #fff;
  opacity: 0.9;
}
.content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
}
</style>
