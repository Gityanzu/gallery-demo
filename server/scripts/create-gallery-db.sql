-- 幂等创建应用账号与数据库（psql -f 执行；需要超级用户权限）
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'gallery') THEN
    CREATE ROLE gallery LOGIN PASSWORD 'gallery';
  END IF;
END
$$;

SELECT 'CREATE DATABASE gallery OWNER gallery'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'gallery')\gexec
