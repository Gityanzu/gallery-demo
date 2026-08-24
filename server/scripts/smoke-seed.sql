-- 临时测试数据（冒烟验证用，验证后清理）
INSERT INTO projects (id, title, description, type, file_name, file_path, file_size, mime_type, thumb_path) VALUES
('demo001', '落日余晖', '海边落日摄影', 'image', 'demo001.jpg', 'uploads/images/demo001.jpg', 204800, 'image/jpeg', 'uploads/thumbs/demo001.webp'),
('demo002', '机械臂', '工业机械臂模型', 'model', 'demo002.glb', 'uploads/models/demo002.glb', 5242880, 'model/gltf-binary', NULL),
('demo003', '城市夜景', '', 'image', 'demo003.jpg', 'uploads/images/demo003.jpg', 102400, 'image/jpeg', 'uploads/thumbs/demo003.webp');
