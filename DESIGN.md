# 图片与三维模型展示系统（Image & 3D Model Gallery）设计文档

> 版本：v1.1 ｜ 日期：2026-08-24 ｜ 状态：待评审
> 变更记录：v1.1 数据存储由 SQLite 切换为 PostgreSQL（连接池 + 参数化查询 + ON CONFLICT 防并发）
> 类型：Demo 级全栈项目（前端 Vue3 + Vite + Three.js，后端 Node.js）
> 存储位置：`E:\znpDemo`

---

## 目录

1. [项目概述](#一项目概述)
2. [技术选型](#二技术选型)
3. [总体架构](#三总体架构)
4. [目录结构](#四目录结构)
5. [后端设计](#五后端设计)
6. [前端设计](#六前端设计)
7. [关键流程时序](#七关键流程时序)
8. [性能优化方案](#八性能优化方案)
9. [任务清单](#九任务清单)
10. [运行与部署（CLI）](#十运行与部署cli)
11. [Git 版本管理策略](#十一git-版本管理策略)
12. [Agent 协作模式](#十二agent-协作模式)
13. [测试方案](#十三测试方案)
14. [风险与注意事项](#十四风险与注意事项)

---

## 一、项目概述

### 1.1 背景与目标

构建一个本地运行的「图片 / 三维模型展示系统」Demo，覆盖完整的**上传 → 存储 → 回显 → 互动（评论/点赞）**链路：

- **上传**：图片（jpg/png/webp/gif）与三维模型（glb/gltf/obj/stl/fbx）上传至本地 Node 服务；
- **回显**：服务端持久化元数据 + 文件，刷新页面后历史项目仍可浏览、查看；
- **互动**：评论支持 **C（增）R（查）U（改）D（删）**，点赞支持**点赞/取消（toggle）**；
- **性能**：页面加载性能是硬性要求，需覆盖首屏、列表、模型加载、内存释放等关键点。

### 1.2 功能需求清单

| # | 需求 | 说明 | 验收标准 |
|---|------|------|----------|
| F1 | 上传图片 | 支持 jpg/png/webp/gif，≤10MB，可多选 | 上传成功后在列表可见，刷新不丢失 |
| F2 | 上传 3D 模型 | 支持 glb/gltf/obj/stl/fbx，≤100MB，可附标题/描述/封面图 | 模型可在线三维查看，刷新后可回显 |
| F3 | 历史项目回显 | 服务端持久化（文件系统 + PostgreSQL），提供列表接口 | 刷新/重启后历史数据仍在 |
| F4 | 评论 CRUD | 对任意项目新增、查看、编辑、删除评论 | 评论实时显示，增删改查全部可用 |
| F5 | 点赞 | 点赞/取消点赞，显示点赞数，匿名用户可操作（clientId 去重） | 点赞数实时更新，重复点赞自动取消 |
| F6 | 性能优化 | 首屏加载、图片懒加载、列表虚拟化、模型加载优化、内存释放 | Lighthouse 性能分 ≥ 85，长列表流畅 |

### 1.3 非功能需求

- 数据持久化：重启服务数据不丢（PostgreSQL + 磁盘文件）；
- 安全：上传文件类型/大小白名单校验，防止路径穿越（文件名服务端生成）；
- 兼容：Chrome / Edge 最新版本；Three.js WebGL 能力检测；
- 工程化：前后端分离目录、统一启动脚本、TypeScript 可选（本 Demo 用 JS 保持轻量，关键处 JSDoc 注释）。

---

## 二、技术选型

| 层 | 技术 | 版本 | 选型理由 |
|----|------|------|----------|
| 前端框架 | Vue 3（Composition API） | ^3.4 | 组合式 API 利于逻辑复用，响应式性能好 |
| 构建工具 | Vite | ^5 | 冷启动快、HMR 快、生产构建优化开箱即用 |
| 3D 渲染 | Three.js | ^0.160 | WebGL 生态最成熟，GLTFLoader/OBJLoader 等齐全 |
| 路由 | Vue Router 4 | ^4.3 | 路由懒加载实现首屏分包 |
| 状态管理 | Pinia | ^2.1 | 轻量、TS 友好、DevTools 支持 |
| HTTP | Axios | ^1.7 | 拦截器统一错误处理、上传进度事件 |
| UI 组件 | Element Plus（按需引入） | ^2.7 | 表单/消息/对话框等开箱即用，按需引入控制体积 |
| 后端框架 | Express | ^4.19 | Node 生态事实标准，中间件丰富 |
| 文件上传 | multer | ^1.4.5-lts | 成熟的多部分表单处理，支持大小限制与内存/磁盘双模式 |
| 数据存储 | PostgreSQL 16 + pg（node-postgres） | ^16 / ^8.13 | 事务/唯一约束/索引完备，连接池高性能，功能与部署均成熟 |
| 缩略图 | sharp | ^0.33 | 高性能图片缩放，批量生成缩略图 |
| 中间件 | cors / compression / morgan | — | 跨域、gzip 压缩、请求日志 |
| 进程管理 | concurrently（dev 时） | ^8 | 一条命令同时起前后端 |

> **部署方式**：本机安装 PostgreSQL 16（推荐）或使用仓库内 `server/docker-compose.yml` 一键启动（`docker compose up -d`）；连接配置走 `server/.env`（模板见 `.env.example`，`DATABASE_URL` 形式），更换环境无需修改业务代码。

### 选型取舍说明

- **为什么选 PostgreSQL**：事务/外键/唯一约束（点赞去重）等关系型能力完备，JSONB 可平滑扩展元数据字段；与 Express + pg 生态配合成熟；本机或 Docker 均可快速部署，且为后续扩展（全文检索、窗口函数统计）留足空间；
- **为什么用 Element Plus 而不用手写**：Demo 追求功能完整度与交互细节，按需引入后体积可控（~150KB gzip）；
- **为什么模型格式主推 glb**：glTF 是 Web 3D 事实标准，二进制 glb 单文件加载最快；obj/stl/fbx 通过对应 Loader 兼容。

---

## 三、总体架构

```
┌─────────────────────────────────────────────────────────────────┐
│                        浏览器 (Chrome/Edge)                        │
│                                                                   │
│  ┌─────────────┐  ┌─────────────┐  ┌──────────────────────────┐  │
│  │  画廊页 /    │  │  上传页 /    │  │  详情页 /view/:id          │  │
│  │  懒加载列表   │  │  队列+进度   │  │  图片灯箱 / 3D 查看器       │  │
│  └──────┬──────┘  └──────┬──────┘  └────────────┬─────────────┘  │
│         │                │                      │                │
│         └────────────────┴──────────────────────┘                │
│                           │ Axios (REST)                         │
│                    ┌──────┴──────┐                               │
│                    │  Pinia 状态  │                               │
│                    │  + 拦截器    │                               │
│                    └──────┬──────┘                               │
└───────────────────────────┼─────────────────────────────────────┘
                            │ HTTP :5173 → 代理 → :3000
┌───────────────────────────┼─────────────────────────────────────┐
│                     Node.js 服务 (Express :3000)                  │
│  ┌────────────────────────┴───────────────────────────┐          │
│  │  routes/  →  controllers/  →  services/  →  repos/ │          │
│  └────────────────────────────────────────────────────┘          │
│   ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│   │ multer 上传   │  │ PostgreSQL   │  │ uploads/ 静态文件     │   │
│   │ + 校验/缩略图 │  │ 元数据       │  │ (images/models/      │   │
│   │              │  │ (projects/   │  │  thumbs) + 缓存头     │   │
│   └──────────────┘  │  likes)      │  └──────────────────────┘   │
│                     └──────────────┘                             │
└─────────────────────────────────────────────────────────────────┘
```

**数据流说明**：

1. 上传：前端 `multipart/form-data` → Express 路由 → multer 落盘 → 校验/生成缩略图 → 写 PostgreSQL 元数据 → 返回项目对象；
2. 浏览：画廊页 `GET /api/projects?page=1&pageSize=12` → 返回分页列表（含缩略图 URL、计数）→ 前端懒加载渲染；
3. 查看：详情页按类型渲染图片灯箱或 Three.js 模型查看器，静态文件走 `GET /uploads/...`（带缓存头）；
4. 互动：评论/点赞均走 REST API 写库，前端乐观更新。

---

## 四、目录结构

```
znpDemo/
├── DESIGN.md                     # 本文档
├── README.md                     # 快速上手说明
├── package.json                  # 根工作区：统一脚本（concurrently）
├── .gitignore
│
├── server/                       # ─── 后端 ───
│   ├── package.json
│   ├── .env.example              # 数据库连接配置模板（DATABASE_URL）
│   ├── docker-compose.yml        # PostgreSQL 一键启动（可选）
│   ├── src/
│   │   ├── index.js              # 入口：装配中间件、路由、静态服务
│   │   ├── config.js             # 端口、上传限制、存储路径、DB 连接等常量
│   │   ├── db/
│   │   │   ├── index.js          # pg 连接池（Pool）初始化
│   │   │   ├── schema.sql        # 建表 DDL（幂等，IF NOT EXISTS）
│   │   │   └── migrate.js        # 执行 schema.sql 的脚本（npm run db:init）
│   │   ├── routes/
│   │   │   ├── projects.routes.js
│   │   │   ├── comments.routes.js
│   │   │   └── likes.routes.js
│   │   ├── controllers/
│   │   │   ├── projects.controller.js
│   │   │   ├── comments.controller.js
│   │   │   └── likes.controller.js
│   │   ├── services/
│   │   │   ├── project.service.js    # 业务：保存、列表、删除（含文件清理）
│   │   │   ├── comment.service.js    # 评论 CRUD + 计数维护
│   │   │   └── like.service.js       # 点赞 toggle + 计数维护
│   │   ├── repositories/
│   │   │   ├── project.repo.js       # 仅参数化 SQL（$1 占位）
│   │   │   ├── comment.repo.js
│   │   │   └── like.repo.js
│   │   ├── middleware/
│   │   │   ├── upload.js             # multer 配置：目录分流/大小/类型
│   │   │   ├── validate.js           # 请求参数校验
│   │   │   └── errorHandler.js       # 统一错误响应
│   │   └── utils/
│   │       ├── fileId.js             # 唯一文件名生成（时间戳+随机）
│   │       ├── thumbnail.js          # sharp 缩略图生成
│   │       └── fileType.js           # 扩展名/MIME 白名单
│   └── data/
│       └── uploads/
│           ├── images/               # 原图
│           ├── models/               # 3D 模型
│           ├── covers/               # 模型封面图
│           └── thumbs/               # 缩略图（320px）
│
└── web/                           # ─── 前端 ───
    ├── package.json
    ├── vite.config.js             # 代理 /api、/uploads → :3000；分包策略
    ├── index.html
    ├── public/
    └── src/
        ├── main.js                # 挂载 + Pinia + Router + 按需 UI
        ├── App.vue
        ├── router/index.js        # 路由懒加载
        ├── api/
        │   ├── http.js            # Axios 实例（拦截器、错误提示）
        │   ├── project.js         # 项目相关接口封装
        │   ├── comment.js
        │   └── like.js
        ├── stores/
        │   ├── gallery.js         # 列表 + 分页 + 无限滚动状态
        │   └── viewer.js          # 当前查看项目 + 评论/点赞状态
        ├── views/
        │   ├── GalleryView.vue    # 画廊（列表页）
        │   ├── UploadView.vue     # 上传页
        │   └── DetailView.vue     # 详情页（灯箱 / 3D 查看器 + 评论）
        ├── components/
        │   ├── gallery/
        │   │   ├── ProjectCard.vue    # 卡片（缩略图/类型徽章/计数）
        │   │   ├── LazyImage.vue      # IntersectionObserver 懒加载
        │   │   └── InfiniteScroll.vue # 滚动触底加载
        │   ├── upload/
        │   │   ├── UploadForm.vue     # 拖拽/选择 + 元信息 + 队列进度
        │   │   └── UploadItem.vue     # 单个文件进度条
        │   ├── viewer/
        │   │   ├── ImageLightbox.vue  # 图片灯箱（缩放/旋转）
        │   │   ├── ModelViewer.vue    # Three.js 查看器
        │   │   └── ViewerControls.vue # 加载进度/操作提示
        │   └── interact/
        │       ├── CommentSection.vue # 评论列表 + 编辑器（CRUD）
        │       ├── CommentItem.vue    # 单条评论（编辑/删除）
        │       └── LikeButton.vue     # 点赞按钮（乐观更新）
        ├── composables/
        │   ├── useLazyLoad.js        # 懒加载通用逻辑
        │   ├── useClientId.js        # 匿名用户 ID（localStorage）
        │   └── useUploadQueue.js     # 上传队列（并发控制）
        └── styles/
            ├── main.css              # 全局样式（暗色主题）
            └── variables.css         # CSS 变量
```

---

## 五、后端设计

### 5.1 分层职责

| 层 | 职责 | 说明 |
|----|------|------|
| `routes` | 定义 URL 与 HTTP 方法映射 | 只做分发，不做业务 |
| `controllers` | 解析请求/组装响应/调用 service | 含参数校验、错误转译 |
| `services` | 业务逻辑（计数维护、文件清理、缩略图） | 与 HTTP 解耦，可复用 |
| `repositories` | 仅执行参数化 SQL（`$1` 占位，防注入） | 数据访问唯一入口 |
| `middleware` | 上传、校验、错误处理 | 横切关注点 |

### 5.2 数据模型（PostgreSQL）

> 初始化：`npm run db:init` 执行 `db/schema.sql`（全部 `IF NOT EXISTS`，可重复执行）；
> 连接：pg `Pool` 从 `DATABASE_URL` 读取（如 `postgres://gallery:gallery@localhost:5432/gallery`）。

```sql
-- 项目（一次上传 = 一个项目，图片类型单文件，模型类型可附封面）
CREATE TABLE IF NOT EXISTS projects (
  id             TEXT PRIMARY KEY,            -- nanoid，如 'a1b2c3d4'
  title          TEXT NOT NULL DEFAULT '',
  description    TEXT NOT NULL DEFAULT '',
  type           TEXT NOT NULL CHECK (type IN ('image', 'model')),
  file_name      TEXT NOT NULL,               -- 磁盘文件名（服务端生成）
  file_path      TEXT NOT NULL,               -- 相对路径，如 uploads/images/xxx.jpg
  file_size      INTEGER NOT NULL,            -- 字节
  mime_type      TEXT NOT NULL,
  thumb_path     TEXT,                        -- 缩略图相对路径（图片必填，模型可为空）
  cover_path     TEXT,                        -- 模型封面（可选）
  like_count     INTEGER NOT NULL DEFAULT 0,  -- 冗余计数，避免 COUNT
  comment_count  INTEGER NOT NULL DEFAULT 0,  -- 冗余计数
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_projects_created_at ON projects(created_at DESC);

-- 评论（完整 CRUD）
CREATE TABLE IF NOT EXISTS comments (
  id          BIGSERIAL PRIMARY KEY,
  project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  author      TEXT NOT NULL DEFAULT '匿名',
  content     TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 500),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_comments_project ON comments(project_id, created_at DESC);

-- 点赞（clientId 唯一约束保证一人一赞）
CREATE TABLE IF NOT EXISTS likes (
  id          BIGSERIAL PRIMARY KEY,
  project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  client_id   TEXT NOT NULL,                  -- 浏览器 localStorage 生成的匿名 ID
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, client_id)              -- 防重复点赞（配合 ON CONFLICT）
);
CREATE INDEX IF NOT EXISTS idx_likes_project ON likes(project_id);
```

> **计数一致性策略**：`like_count` / `comment_count` 采用**冗余字段 + 事务内同步维护**（点赞 toggle 与计数更新在同一事务，见下节 ON CONFLICT 实现），列表页免去子查询 COUNT，提升加载速度；同时提供 `GET /api/projects/:id/stats` 兜底校准接口（开发期用于对账，可选实现）。

### 5.3 REST API 设计

统一约定：`Content-Type: application/json`；错误响应体 `{ "code": 400, "message": "..." }`。

#### 项目（Projects）

| 方法 | 路径 | 说明 | 请求 | 响应 |
|------|------|------|------|------|
| POST | `/api/projects` | 上传（multipart） | 字段：`title`、`description`、`type`(image/model)、`file`(必填)、`cover`(模型可选)、`clientId` | `201` 项目对象 |
| GET | `/api/projects` | 分页列表 | `?page=1&pageSize=12&type=&keyword=` | `{ list, total, page, pageSize, hasMore }` |
| GET | `/api/projects/:id` | 详情 | — | `200` 项目对象（含 fileUrl/thumbUrl） |
| DELETE | `/api/projects/:id` | 删除（含磁盘文件） | — | `204` |
| GET | `/api/projects/:id/stats` | 计数对账（可选） | — | `{ likeCount, commentCount }` |

`GET /api/projects` 响应示例：

```json
{
  "list": [
    {
      "id": "a1b2c3d4",
      "title": "机械臂模型",
      "type": "model",
      "fileUrl": "/uploads/models/a1b2c3d4.glb",
      "thumbUrl": null,
      "coverUrl": "/uploads/covers/a1b2c3d4.jpg",
      "likeCount": 3,
      "commentCount": 2,
      "createdAt": "2026-08-24 10:00:00"
    }
  ],
  "total": 45,
  "page": 1,
  "pageSize": 12,
  "hasMore": true
}
```

#### 评论（Comments，完整 CRUD）

| 方法 | 路径 | 说明 | 请求体 | 响应 |
|------|------|------|--------|------|
| GET | `/api/projects/:id/comments` | 分页查评论 | `?page=1&pageSize=20` | `{ list, total, hasMore }` |
| POST | `/api/projects/:id/comments` | 新增评论 | `{ author?, content }` | `201` 评论对象 |
| PUT | `/api/comments/:id` | 编辑评论 | `{ content }` | `200` 评论对象 |
| DELETE | `/api/comments/:id` | 删除评论 | — | `204` |

校验规则：`content` 去首尾空格后长度 1~500；`author` 默认「匿名」，长度 ≤ 20。

#### 点赞（Likes）

| 方法 | 路径 | 说明 | 请求体 | 响应 |
|------|------|------|--------|------|
| POST | `/api/projects/:id/like` | 点赞/取消（toggle） | `{ clientId }` | `200 { liked: true/false, likeCount }` |
| GET | `/api/projects/:id/like/status` | 查询当前用户点赞态 | `?clientId=` | `200 { liked }` |

> 点赞是**幂等 toggle**：已赞再点 = 取消；事务内执行 `DELETE` 或 `INSERT` 并同步 `like_count`。
> 并发安全实现：先 `INSERT INTO likes ... ON CONFLICT (project_id, client_id) DO NOTHING`，受影响行数为 0 说明已赞过，转 `DELETE`——天然防并发重复点赞，无需先查后写。

#### 静态资源

| 路径 | 说明 | 缓存策略 |
|------|------|----------|
| `/uploads/images/*` | 原图 | `Cache-Control: public, max-age=31536000, immutable`（内容寻址文件名） |
| `/uploads/thumbs/*` | 缩略图 | 同上 |
| `/uploads/models/*` | 模型 | `public, max-age=31536000, immutable` |
| `/uploads/covers/*` | 封面 | 同上 |

### 5.4 文件存储策略

1. **目录分流**：按类型落盘 `uploads/{images|models|covers|thumbs}/`；
2. **文件名服务端生成**：`<时间戳8位hex>-<nanoid8位>.<ext>`，**绝不使用原始文件名**（防路径穿越/重名/中文乱码）；
3. **类型白名单**：
   - 图片：`.jpg/.jpeg/.png/.webp/.gif`，MIME 匹配 `image/*`，≤ 10MB；
   - 模型：`.glb/.gltf/.obj/.stl/.fbx`，≤ 100MB（multer `limits.fileSize`）；
   - 封面：图片同款规则，≤ 5MB；
   - 双重校验：先按扩展名拦截，再按 MIME 头（magic number 可后续增强）。
4. **缩略图**：图片上传成功后用 `sharp` 生成 320px 宽（`resize(320, 320, { fit: 'cover' })`）WebP 缩略图到 `thumbs/`；gif 首帧缩略；模型无封面时 `thumbUrl=null`，前端显示默认 3D 图标卡片；
5. **删除清理**：删除项目时同事务删除 DB 记录 + 异步删除关联磁盘文件（原图/封面/缩略图），`fs.unlink` 容错忽略不存在。

### 5.5 后端性能设计

| 手段 | 实现 | 收益 |
|------|------|------|
| 连接池 | pg `Pool`（默认 10 连接，`max` 可按需调大） | 复用连接，避免每次请求新建/销毁开销 |
| 参数化查询 | repo 层全部 `$1/$2` 占位参数（pg prepared statement） | 防注入，执行计划可复用 |
| 事务 | `BEGIN/COMMIT` 批量写（明细 + 计数同事务） | 一致性 + 并发安全 |
| 索引 | `created_at DESC`、`comments(project_id)`、`likes UNIQUE(project_id, client_id)` | 列表/子查询/去重加速 |
| 冗余计数 | `like_count/comment_count` 字段 | 列表免 COUNT 子查询 |
| 分页 | `LIMIT ? OFFSET ?`，pageSize 上限 50 | 控制单次响应体 |
| gzip | `compression` 中间件 | JSON 响应体积降 ~70% |
| 静态缓存 | `express.static` + `maxAge: '1y'` + ETag | 重复请求 304 / 走缓存 |
| 上传直落盘 | multer `diskStorage`（非内存） | 大模型不占 Node 堆内存 |
| 缩略图异步 | sharp 在响应后 `queueMicrotask` 生成（先返回，稍后回填）或同步小图 | 上传响应不阻塞（Demo 采用同步生成小图，320px 毫秒级，保证回显立即可用） |

---

## 六、前端设计

### 6.1 页面与路由

| 路由 | 页面 | 职责 |
|------|------|------|
| `/` | GalleryView | 画廊：分页 + 无限滚动 + 类型筛选 |
| `/upload` | UploadView | 上传：拖拽/多选、元信息、队列进度 |
| `/view/:id` | DetailView | 详情：灯箱 / 3D 查看器 + 评论点赞 |

三个路由均 `() => import(...)` **懒加载**，Three.js 仅在进入详情页（模型类型）时才加载。

### 6.2 组件树

```
App.vue（顶栏 + 路由出口）
├── GalleryView
│   ├── InfiniteScroll（触底加载）
│   └── ProjectCard × N（LazyImage / 类型徽章 / 计数）
├── UploadView
│   └── UploadForm
│       └── UploadItem × N（进度条、取消、重试）
└── DetailView
    ├── ImageLightbox（图片：缩放/旋转/全屏）
    ├── ModelViewer（Three.js：场景/控制器/进度）
    ├── LikeButton（乐观更新）
    └── CommentSection
        └── CommentItem（编辑态/删除确认）
```

### 6.3 状态管理（Pinia）

**`gallery` store**：`list`、`page`、`hasMore`、`loading`、`filter`；动作：`fetchNextPage()`、`removeProject(id)`（删除后本地移除 + 计数回退）。

**`viewer` store**：`project`、`comments`、`commentPage`、`liked`、`likeCount`；动作：`loadProject(id)`、`toggleLike()`、`addComment/updateComment/removeComment`（均乐观更新 + 失败回滚）。

> 评论/点赞采用**乐观更新**：先改本地 state 渲染，再发请求；失败则回滚并 toast 提示，交互零等待。

### 6.4 上传流程设计（细节）

1. **文件预检**（前端）：扩展名白名单、大小限制、`type === 'model'` 时自动识别 loader 支持格式；不合法直接拦截并提示；
2. **队列并发控制**：`useUploadQueue` 实现并发数为 2 的队列（`Promise` + 信号量），多文件时避免同时打满带宽；
3. **元信息**：标题默认取文件名（去扩展名）、描述可选；模型可选封面图（默认无 → 前端用 3D 占位卡）；
4. **进度**：Axios `onUploadProgress` 驱动进度条；失败项可单独重试/移除；
5. **成功回显**：全部完成后 `router.push('/')` 并触发 `gallery.fetchNextPage()`（新数据在首屏）；同时 toast「上传成功」；
6. **clientId**：`useClientId` 首次访问生成 `crypto.randomUUID()` 存 `localStorage`，随上传/点赞请求携带。

### 6.5 画廊回显设计（细节）

- **无限滚动**：`InfiniteScroll` 组件监听滚动容器（`IntersectionObserver` 观察哨兵元素），触底调用 `fetchNextPage()`；防抖 + `loading` 锁防止重复请求；
- **图片懒加载**：`LazyImage` 组件：未进入视口时渲染 `<div>` 占位（CSS 渐变骨架屏），进入视口后动态创建 `Image` 预加载，完成后再设为 `src`（避免闪烁）；已加载 URL 用 `Map` 缓存；
- **卡片**：展示缩略图（320px WebP）、类型徽章（📷/🧊）、标题、点赞/评论计数、相对时间（`dayjs` 或手写格式化）；
- **筛选**：顶部 Tab（全部/图片/模型），切换时重置分页并请求；
- **空态/骨架屏**：首次加载展示 8 个骨架卡片，避免白屏跳动。

### 6.6 图片查看器（灯箱）

- 点击卡片进入 `/view/:id`，图片类型渲染大图（原图 URL）；
- 交互：滚轮缩放（0.5x~4x）、拖拽平移、旋转 90°、全屏（`requestFullscreen`）；
- 实现：CSS `transform` + 状态机，避免引入重型库；`loading` 期间显示骨架。

### 6.7 Three.js 模型查看器（重点）

**加载器映射**：

| 扩展名 | Loader | 说明 |
|--------|--------|------|
| .glb / .gltf | `GLTFLoader` | 首选格式，支持 PBR 材质 |
| .obj | `OBJLoader`（+ 可选 MTL） | 仅几何体 |
| .stl | `STLLoader` | 纯几何，自动补材质 |
| .fbx | `FBXLoader` | 兼容老资产 |

**场景配置**：

```js
// 关键配置项（示意）
renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)) // 限制 DPR，防高 DPI 卡顿
renderer.outputColorSpace = THREE.SRGBColorSpace

scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.2)) // 环境光
const dir = new THREE.DirectionalLight(0xffffff, 2); dir.position.set(5, 10, 7) // 主光

camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 2000)
controls = new OrbitControls(camera, renderer.domElement) // enableDamping

// 模型居中缩放：Box3 包围盒 → 归一化到相机视野
const box = new THREE.Box3().setFromObject(model)
const center = box.getCenter(new THREE.Vector3())
model.position.sub(center)               // 模型居中
const size = box.getSize(new THREE.Vector3())
const dist = size.length() / (2 * Math.tan((camera.fov * Math.PI) / 360))
camera.position.set(dist, dist * 0.6, dist).add(model.position)
camera.near = dist / 100; camera.far = dist * 100
```

**加载与内存管理**（性能关键）：

1. **按需动态导入**：`ModelViewer.vue` 内 `await import('three')` 与各 Loader，进入详情页才拉取 three chunk（构建时 `manualChunks` 单独分包）；
2. **加载进度**：`GLTFLoader.load(url, cb, onProgress, onError)` 用 `progress.total` 计算百分比展示进度条，加载完成淡入画布；
3. **全量释放**（离开页面时在 `onBeforeUnmount` 执行）：

```js
function disposeScene() {
  scene.traverse(obj => {
    if (obj.geometry) obj.geometry.dispose()
    obj.material?.forEach ? obj.material.forEach(disposeMat) : disposeMat(obj.material)
  })
  renderer.dispose()                 // 释放 GL 上下文资源
  renderer.forceContextLoss?.()      // 强制释放 WebGL 上下文
  controls.dispose()
  renderer.domElement.remove()
}
```

4. **渲染循环**：`requestAnimationFrame` 在组件卸载时取消；`controls.addEventListener('change', render)` 仅在交互时渲染（静态展示场景省电省 CPU），旋转动画可加 `autoRotate` 开关；
5. **失败兜底**：加载失败显示错误卡片 + 重试按钮；WebGL 不可用时提示降级（`WebGL.isWebGLAvailable()`）。

### 6.8 评论/点赞交互（细节）

- **评论列表**：分页加载（每页 20 条，倒序）；新评论插入列表顶部；编辑使用行内 `textarea` 切换编辑态，支持 Esc 取消；
- **删除确认**：`ElMessageBox.confirm` 二次确认，删除后本地移除 + `comment_count - 1`；
- **点赞**：`LikeButton` 点击即变色 + 计数 ±1（乐观），请求失败回滚；进入详情页时 `GET like/status` 恢复点赞态；
- **时间显示**：评论/项目时间格式化「刚刚 / n 分钟前 / n 小时前 / 日期」。

---

## 七、关键流程时序

### 7.1 上传流程

```
用户 ── 选择文件 ──> UploadForm（前端预检：类型/大小）
       │
       ├─ 队列(并发2) ── POST /api/projects (multipart) ──> multer 落盘
       │                                                    ├─ 扩展名+MIME 校验（失败 400）
       │                                                    ├─ sharp 生成缩略图
       │                                                    └─ 事务写 projects + 索引
       │  <── 201 项目对象 ──────────────────────────────
       │
       └─ 全部完成 → router.push('/') → gallery.fetchNextPage() → 列表回显新项目
```

### 7.2 浏览回显流程

```
页面刷新 ──> GalleryView 挂载 ──> GET /api/projects?page=1 ──> PostgreSQL 查询（走索引）
       │                                                       └─ 返回 list+total
       ├─ ProjectCard 渲染：LazyImage 懒加载 thumbs/xxx.webp（缓存头 1y）
       ├─ 滚动触底 ──> GET page=2 ...（hasMore=false 停止）
       └─ 点击卡片 ──> /view/:id ──> GET 详情 + 评论 + 点赞态
                          └─ 图片: 原图灯箱 ｜ 模型: 动态 import three → 加载 .glb → 渲染
```

### 7.3 评论点赞流程

```
评论: POST /api/projects/:id/comments {content} ──> 事务 INSERT + comment_count+1
      └─ 前端乐观插入顶部 → 成功保底 → 失败回滚
点赞: POST /api/projects/:id/like {clientId}
      └─ 事务: INSERT ... ON CONFLICT DO NOTHING（无行受影响则 DELETE）+ 计数同步 → 返回 {liked, likeCount}
```

---

## 八、性能优化方案

> 目标：**首屏 FCP ≤ 1.5s（本地）、长列表 60fps 滚动、模型加载不卡主线程、无内存泄漏**。

### 8.1 首屏加载

| 手段 | 实现 | 收益 |
|------|------|------|
| 路由懒加载 | `() => import()` 三个页面 | 首屏只载画廊 JS |
| Three.js 分包 | Vite `manualChunks: { three: ['three'] }` | 不进首屏，仅详情页按需加载 |
| Element Plus 按需 | `unplugin-vue-components` + `unplugin-auto-import` | 首屏 CSS/JS 显著缩小 |
| 骨架屏 | 首屏 8 个卡片骨架 | 无白屏，LCP 感知更快 |
| 预加载关键资源 | `<link rel="preload">` 首屏字体（如有） | 减少阻塞 |

### 8.2 图片优化

| 手段 | 实现 |
|------|------|
| 服务端缩略图 | 320px WebP（sharp），列表绝不加载原图 |
| 懒加载 | `LazyImage` + IntersectionObserver，`rootMargin: 200px` 提前加载 |
| 缓存 | 静态资源 `max-age=1y`（内容寻址文件名），重复浏览 0 请求 |
| 尺寸稳定 | 卡片固定宽高比（aspect-ratio），避免 CLS 布局抖动 |

### 8.3 模型加载优化

| 手段 | 实现 |
|------|------|
| 按需加载 | `dynamic import('three')`，未进详情页不下载 170KB+ 的 three chunk |
| DPR 限制 | `setPixelRatio(Math.min(dpr, 2))` |
| 交互才渲染 | `controls change` 驱动 render，替代持续 rAF |
| 加载进度 | onProgress 百分比 + 骨架占位 |
| 静态展示模式 | `autoRotate` 默认关（省电），用户可开启 |

### 8.4 列表渲染优化

| 手段 | 实现 |
|------|------|
| 无限滚动 + 分页 | 每页 12 条，`hasMore` 控制终止 |
| 虚拟化兜底 | 若数据量 > 200 条，列表组件切换为 `vue-virtual-scroller`（Demo 预留，默认分页足够） |
| 防抖 | 滚动加载 100ms 防抖 + `loading` 锁 |
| key 稳定 | `:key="item.id"`，减少 diff 开销 |

### 8.5 网络层优化

| 手段 | 实现 |
|------|------|
| gzip | 后端 `compression`，Vite 构建 gzip 产物 |
| HTTP 缓存 | 静态 1y / API 短缓存（列表 30s `stale-while-revalidate` 可选） |
| 请求合并 | 详情页并行请求详情+评论+点赞态（`Promise.all`） |
| 错误重试 | Axios 拦截器对 GET 做 1 次退避重试 |

### 8.6 内存管理

| 手段 | 实现 |
|------|------|
| Three.js 全量释放 | geometry/material/texture/renderer/controls 全 dispose（见 6.7） |
| rAF 取消 | 组件卸载 `cancelAnimationFrame` |
| 事件清理 | `ResizeObserver`、`IntersectionObserver`、`window.resize` 监听器全部 `off` |
| 大图降采样 | 灯箱图片 `max-width: 90vw`，浏览器按显示尺寸解码（`decoding="async"`） |

### 8.7 性能验证手段

| 工具 | 验证项 | 预期 |
|------|--------|------|
| Chrome DevTools Network | 首屏请求数/体积 | JS 首屏 < 300KB gzip，0 冗余大图 |
| Lighthouse | FCP/LCP/CLS | 性能分 ≥ 85 |
| Memory 面板 | 反复进出详情页 | 堆内存不持续增长（无泄漏） |
| Performance 面板 | 列表滚动 | 无长任务（>50ms）卡顿 |
| 后端日志 | 接口耗时 | 列表接口 P95 < 50ms（本地） |

---

## 九、任务清单

> 每阶段产出独立可运行、可验证的增量；遵循 TDD 原则：先写接口测试/冒烟清单，再实现。

### 阶段 0：工程初始化（0.5h）
- [ ] `git init`，创建根 `package.json`（workspaces 或 scripts 聚合）、`.gitignore`
- [ ] 创建 `server/`（`npm init -y`，安装 express/multer/pg/sharp/cors/compression/morgan/nanoid/dotenv）
- [ ] 编写 `server/docker-compose.yml`（postgres:16-alpine、5432、volume 持久化）与 `.env.example`（DATABASE_URL 模板）
- [ ] 创建 `web/`（`npm create vite@latest web -- --template vue`，安装 vue-router/pinia/axios/three/element-plus）
- [ ] Vite dev 代理 `/api`、`/uploads` → `http://localhost:3000`
- [ ] 提交 `chore: init monorepo scaffold`

### 阶段 1：后端基础（1h）
- [ ] 启动 PostgreSQL（本机服务或 `docker compose -f server/docker-compose.yml up -d`）+ 创建数据库
- [ ] `db/schema.sql` + `db/index.js`（pg Pool、幂等建表）+ `db/migrate.js`（`npm run db:init`）+ seed 2 条演示数据可选
- [ ] Express 入口：morgan / cors / compression / express.json / 静态目录 / 错误中间件
- [ ] `GET /api/projects` 分页列表（repo→service→controller→route 全链路）
- [ ] 用 curl 冒烟：`curl http://localhost:3000/api/projects` 返回空列表 200（验证 DB 连通）
- [ ] 提交 `feat: server skeleton with project list API`

### 阶段 2：上传与文件管理（1.5h）
- [ ] `middleware/upload.js`：multer diskStorage、目录分流、大小/扩展名限制
- [ ] `POST /api/projects`：保存元数据 + sharp 缩略图（图片）
- [ ] `GET /api/projects/:id` 详情、`DELETE /api/projects/:id`（连带清理文件）
- [ ] curl 冒烟：上传一张测试图 → 列表可见 → 缩略图可访问 → 删除后 404
- [ ] 提交 `feat: upload & file management APIs`

### 阶段 3：评论与点赞（1h）
- [ ] comments 表 CRUD 四个接口 + 计数事务维护
- [ ] likes toggle 接口（UNIQUE 约束 + 事务计数）
- [ ] curl 冒烟：增→查→改→删评论；连续两次点赞计数不变
- [ ] 提交 `feat: comment CRUD & like toggle APIs`

### 阶段 4：前端骨架与画廊（1.5h）
- [ ] 路由懒加载 + 顶栏 + 暗色主题全局样式
- [ ] `api/http.js`（拦截器/错误 toast）+ project/comment/like 接口封装
- [ ] GalleryView：InfiniteScroll + ProjectCard + LazyImage + 骨架屏 + 类型筛选
- [ ] 联调：后端 seed 数据在页面正常回显，滚动分页正常
- [ ] 提交 `feat: gallery page with lazy load & infinite scroll`

### 阶段 5：上传页（1.5h）
- [ ] UploadForm：拖拽区 + 多选 + 预检 + UploadItem 进度条
- [ ] useUploadQueue 并发队列 + 失败重试
- [ ] 联调：图片/模型各传一次 → 跳转列表 → 新项目可见
- [ ] 提交 `feat: upload page with queue & progress`

### 阶段 6：详情页与查看器（2h）
- [ ] DetailView 布局 + 并行拉取详情/评论/点赞态
- [ ] ImageLightbox（缩放/拖拽/旋转/全屏）
- [ ] ModelViewer：动态 import three + 多格式 Loader + 居中缩放 + 进度条 + 完整 dispose
- [ ] 提交 `feat: detail viewer (lightbox & three.js)`

### 阶段 7：评论点赞前端（1.5h）
- [ ] CommentSection/CommentItem：CRUD 交互 + 乐观更新 + 二次确认
- [ ] LikeButton：乐观 toggle + 状态恢复
- [ ] 联调全流程回归
- [ ] 提交 `feat: comments & like interactions`

### 阶段 8：性能优化与收尾（2h）
- [ ] Vite 分包（three 独立 chunk）+ 按需引入 Element Plus
- [ ] 静态缓存头核对、gzip 确认
- [ ] 反复进出详情页验证内存无泄漏（Memory 面板）
- [ ] Lighthouse 跑分 ≥ 85
- [ ] README.md（启动步骤、端口、API 速查）
- [ ] 提交 `perf: bundle splitting & cache headers` + `docs: README`

---

## 十、运行与部署（CLI）

### 环境要求
- Node.js ≥ 18（建议 20 LTS）
- Windows 10/11（本机 25H2）或 macOS/Linux
- PostgreSQL ≥ 14（本机安装，或 Docker Desktop + 仓库内 `server/docker-compose.yml` 一键启动）

### 启动步骤

```powershell
# 1. 启动 PostgreSQL（二选一）
docker compose -f server/docker-compose.yml up -d   # 方式 A：Docker 一键（推荐）
# 或本机安装 PostgreSQL 并创建数据库：createdb gallery   # 方式 B：本机服务

# 2. 配置数据库连接（首次执行）
Copy-Item server/.env.example server/.env            # 按需修改 DATABASE_URL

# 3. 初始化表结构（幂等，可重复执行）
npm run db:init

# 4. 安装依赖（根目录）
npm install --prefix server
npm install --prefix web

# 5. 开发模式（根目录一条命令，同时起前后端）
npm run dev
#    前端: http://localhost:5173  （Vite HMR）
#    后端: http://localhost:3000   （Express）

# 3. 生产构建与启动
npm run build          # 构建 web → web/dist
npm start              # 后端托管 web/dist + API，单端口 :3000 访问
```

### 常用命令速查

| 命令 | 位置 | 作用 |
|------|------|------|
| `npm run dev` | 根 | concurrently 同时启动前后端 |
| `npm run dev:server` | 根 | 仅后端（端口 3000） |
| `npm run dev:web` | 根 | 仅前端（端口 5173） |
| `npm run build` | web | 生产构建（分包 + gzip） |
| `npm run db:init` | server | 执行 schema.sql 初始化表结构（幂等） |
| `npm start` | server | 生产模式：静态托管 + API |
| `npm run test:api` | server | 接口冒烟脚本（curl 序列） |

---

## 十一、Git 版本管理策略

- **分支模型**：`main`（可运行主线）＋ 功能分支 `feat/*`（如 `feat/upload`），每阶段合并一次；
- **提交规范**（Conventional Commits）：
  - `feat:` 新功能（如 `feat: comment CRUD APIs`）
  - `fix:` 缺陷修复
  - `perf:` 性能优化
  - `docs:` 文档（如 `docs: DESIGN.md`）
  - `chore:` 工程配置
- **里程碑**：M1 后端 API 全通 → M2 前端页面全通 → M3 性能达标；
- 每阶段提交一次，确保任意 commit 可运行（不提交半成品）。

---

## 十二、Agent 协作模式

本项目可由 AI Agent 按阶段驱动实施：

1. **计划阶段（当前）**：本设计文档 + 任务清单即 Agent 的输入规范；
2. **执行阶段**：按「阶段 0 → 8」逐项实施，每阶段结束后：
   - 运行冒烟测试/curl 验证；
   - 检查 `GetProblems` 无编译错误；
   - `git commit` 提交该阶段增量；
3. **评审阶段**：Agent 自查（需求覆盖度、占位符、类型一致性）+ 用户人工验收（上传/回显/评论/点赞/性能）；
4. **上下文管理**：每个阶段任务独立、文件边界清晰（routes/controllers/services/repositories），Agent 可在小上下文内完成单阶段修改。

---

## 十三、测试方案

### 13.1 后端接口冒烟（scripts/smoke.sh 或 .ps1）

```bash
# 依次验证（脚本化）
curl -s localhost:3000/api/projects                    # 期望 200 + JSON
curl -s -F "file=@test.jpg" -F "title=t" -F "type=image" localhost:3000/api/projects   # 201
curl -s localhost:3000/api/projects                    # 列表含新项目
curl -s -X POST localhost:3000/api/projects/<id>/comments -H "Content-Type: application/json" -d '{"content":"hello"}'  # 201
curl -s -X PUT localhost:3000/api/comments/<cid> -d '{"content":"edited"}' -H "Content-Type: application/json"           # 200
curl -s -X DELETE localhost:3000/api/comments/<cid>    # 204
curl -s -X POST localhost:3000/api/projects/<id>/like -d '{"clientId":"u1"}' -H "Content-Type: application/json"        # liked:true
curl -s -X POST localhost:3000/api/projects/<id>/like -d '{"clientId":"u1"}' -H "Content-Type: application/json"        # liked:false
```

### 13.2 前端手动冒烟清单

| # | 操作 | 期望 |
|---|------|------|
| 1 | 打开 `/` | 骨架屏 → 列表回显，无白屏 |
| 2 | 滚动到底 | 自动加载下一页至 hasMore=false |
| 3 | 上传 5 张图 + 2 个模型（并发） | 进度条正常，完成后列表首屏可见 |
| 4 | 上传非法文件（.exe / 超大小） | 前端预检拦截 + 后端双重校验 |
| 5 | 点击图片卡片 | 灯箱缩放/拖拽/旋转正常 |
| 6 | 点击模型卡片 | 进度条 → 模型居中可旋转缩放 |
| 7 | 评论增→改→删 | 乐观更新即时生效，刷新后一致 |
| 8 | 点赞两次 | 计数 0→1→0，刷新后状态一致 |
| 9 | 刷新页面 | 所有历史项目仍在（回显） |
| 10 | 反复进出模型详情 10 次 | Memory 面板无持续增长 |

---

## 十四、风险与注意事项

| 风险 | 影响 | 对策 |
|------|------|------|
| PostgreSQL 未安装/未启动 | 后端无法连接数据库 | docker-compose 一键启动 + 启动时连接检查与友好报错（提示检查 .env） |
| 大模型（>50MB）上传慢/超时 | 用户体验差 | 前端超时放宽至 5min + 进度提示；必要时后续加分片 |
| fbx/obj 无 PBR 材质表现差 | 展示效果一般 | 文档标注「glb 体验最佳」，加载器补默认材质 |
| WebGL 上下文泄漏 | 反复进出页面崩溃 | 严格 dispose + forceContextLoss + rAF 取消（6.7） |
| 上传路径穿越/恶意文件 | 安全 | 服务端生成文件名 + 白名单双重校验 |
| 评论 XSS | 安全 | 前端渲染转义（Vue 默认转义，禁 v-html）；后端限长 |
| 并发点赞竞态 | 计数不准确 | PostgreSQL 事务 + UNIQUE 约束 + `ON CONFLICT DO NOTHING` 兜底 |

---

## 附：演示数据建议

开发期可 seed 3 条示例（1 张图片 + 1 个 glb 模型 + 1 条评论），便于立即看到回显效果；示例模型可选用 Three.js 官方示例 glb（如 DamagedHelmet.glb，CC 许可）。
