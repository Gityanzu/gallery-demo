# Gallery 展示系统（图片与三维模型展示 Demo）

基于 Vue 3 + Node.js + PostgreSQL 的本地图片 / 3D 模型展示系统，支持上传、画廊回显、评论与点赞，并针对页面加载做了完整的性能优化。

## 功能

- **上传**：图片（jpg/png/webp/gif ≤10MB）与 3D 模型（glb/gltf/obj/stl/fbx ≤100MB）上传到本地 Node 服务；模型可选封面；前端预检 + 后端双重校验
- **回显**：刷新后画廊展示全部历史项目；缩略图（320px WebP）懒加载、无限滚动分页、类型 Tab 筛选
- **查看**：图片灯箱（滚轮缩放 / 拖拽平移 / 旋转 90° / 全屏）；模型 Three.js 查看器（glb/gltf/obj/stl/fbx，居中缩放 / 自动旋转 / 加载进度）
- **互动**：评论 CRUD（昵称可选、500 字上限、行内编辑、删除二次确认）；点赞 toggle（幂等、防并发）；均乐观更新 + 失败回滚
- **性能**：three 独立分包且仅详情页懒加载、Element Plus 按需引入、路由级代码分割、图片懒加载 + 骨架屏、gzip 压缩、静态资源 1 年强缓存

## 技术栈

| 端 | 技术 |
|----|------|
| 前端 | Vue 3.5（Composition API）、Vite 8、Vue Router 4、Pinia、Axios、Three.js、Element Plus（按需） |
| 后端 | Node.js、Express 4、pg（连接池）、multer、sharp（缩略图）、nanoid、compression |
| 数据库 | PostgreSQL ≥ 14（本机安装或 Docker） |

## 目录结构

```
znpDemo/
├── DESIGN.md            # 设计文档（架构 / API / 性能方案 / 任务清单）
├── server/              # Node 后端（:3000）
│   ├── src/
│   │   ├── routes/      # URL 分发
│   │   ├── controllers/ # 请求解析 / 响应组装
│   │   ├── services/    # 业务逻辑（事务、计数维护、文件清理）
│   │   ├── repositories/# 参数化 SQL（唯一数据访问入口）
│   │   ├── middleware/  # 上传 / 校验 / 错误处理
│   │   ├── utils/       # 缩略图、文件类型白名单、错误工具
│   │   └── db/          # pg 连接池 + schema.sql + 迁移
│   ├── data/uploads/    # 上传文件（images / models / thumbs / covers）
│   ├── scripts/         # 建库脚本、冒烟数据、测试模型生成器
│   └── docker-compose.yml
└── web/                 # Vue 前端（:5173）
    └── src/
        ├── views/       # 画廊 / 上传 / 详情（路由懒加载）
        ├── components/  # gallery / upload / viewer / interact
        ├── stores/      # gallery（列表）、viewer（详情+评论点赞）
        ├── composables/ # clientId、上传队列（并发 2）
        └── api/         # axios 封装（拦截器 + GET 重试）
```

## 快速开始

### 1. 准备 PostgreSQL

**方式 A：本机安装**（推荐，性能好）

```bash
# 首次：创建用户与数据库（需用超级用户执行）
psql -U postgres -f server/scripts/create-gallery-db.sql
```

**方式 B：Docker**

```bash
docker compose -f server/docker-compose.yml up -d
```

### 2. 启动后端（:3000）

```bash
cd server
npm install
cp .env.example .env        # 按需修改数据库连接
npm run db:init             # 初始化表结构（幂等）
npm run dev                 # node --watch
```

健康检查：`curl http://localhost:3000/api/health` → `{"ok":true,...}`

### 3. 启动前端（:5173）

```bash
cd web
npm install
npm run dev
```

浏览器打开 http://localhost:5173 （`/api` 与 `/uploads` 自动代理到 :3000）

### 4. 演示数据（可选）

```bash
node server/scripts/gen-test-model.js  # 生成最小合法 GLB（可上传到「模型」Tab）
psql -U gallery -d gallery -f server/scripts/smoke-seed.sql   # 3 条直插演示数据
```

## 端口

| 服务 | 端口 | 说明 |
|------|------|------|
| 前端 dev server | 5173 | Vite，代理 /api、/uploads |
| 后端 API | 3000 | Express + PostgreSQL |
| PostgreSQL | 5432 | gallery / gallery |

## API 速查

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/projects?page&pageSize&type&keyword` | 分页列表（含缩略图与计数） |
| GET | `/api/projects/:id` | 详情 |
| POST | `/api/projects` | 上传（multipart：type/title/description/file/cover） |
| DELETE | `/api/projects/:id` | 删除（级联评论点赞 + 清理磁盘文件） |
| GET | `/api/projects/:id/comments?page&pageSize` | 评论分页 |
| POST | `/api/projects/:id/comments` | 发评论 `{ author?, content }` |
| PUT | `/api/comments/:id` | 改评论 `{ content }` |
| DELETE | `/api/comments/:id` | 删评论 |
| POST | `/api/projects/:id/like` | 点赞 toggle `{ clientId }` → `{ liked, likeCount }` |
| GET | `/api/projects/:id/like/status?clientId=` | 点赞态恢复 |
| GET | `/api/health` | 健康检查（含 DB 连通） |
| GET | `/uploads/...` | 静态文件（max-age 1y immutable） |

## 性能设计

| 手段 | 实现 |
|------|------|
| 首屏体积 | 路由懒加载 + 分包：vue 29KB / element-plus 163KB（按需）/ three 848KB（**仅模型详情页**动态加载，gzip 220KB） |
| 图片 | 上传时 sharp 生成 320px WebP 缩略图；IntersectionObserver 懒加载（提前 200px）；`decoding=async` |
| 滚动 | 无限滚动（哨兵 + loading 锁）、首屏 8 骨架卡片防白屏 |
| 网络 | gzip 压缩、静态资源 `Cache-Control: max-age=31536000, immutable`、GET 失败 1 次退避重试 |
| 数据库 | 分页 LIMIT/OFFSET、列表计数冗余字段、点赞 `ON CONFLICT DO NOTHING` 防并发 |
| 内存 | Three.js 全量 dispose（geometry/material/texture/renderer/context）、rAF 取消、Observer 断开 |

## 常见问题

- **psql 找不到**：Windows 本机安装的 PostgreSQL 不在 PATH，用全路径 `"C:\Program Files\PostgreSQL\<版本>\bin\psql.exe"`
- **上传 413**：超出大小限制（图片 10MB / 模型 100MB / 封面 5MB），前端预检与后端双重校验
- **模型显示黑色 / 无材质**：obj/fbx 可能无 PBR 材质，推荐 glb 体验最佳；查看器已补环境光 + 平行光
- **WebGL 不可用**：查看器提示降级，检查浏览器硬件加速

## 演示数据说明

当前画廊数据为开发冒烟测试数据（同一张测试图片多次上传、一个最小三角形 GLB、用户上传的真实 GLB `web/public/911.glb` 可作为演示模型），可通过管理端 DELETE API 清理。
