-- 图片与三维模型展示系统 表结构（幂等，可重复执行）
-- 执行：npm run db:init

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

-- 评论（完整 CRUD；client_id 记录创建者，编辑/删除需归属匹配）
CREATE TABLE IF NOT EXISTS comments (
  id          BIGSERIAL PRIMARY KEY,
  project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  client_id   TEXT,                         -- 创建者匿名 ID（旧评论为 NULL，不可编辑）
  author      TEXT NOT NULL DEFAULT '匿名',
  content     TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 500),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- 既有库迁移：幂等补列
ALTER TABLE comments ADD COLUMN IF NOT EXISTS client_id TEXT;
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
