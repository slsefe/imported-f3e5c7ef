-- 会员功能的数据表：会话（Google 登录后由站点 Worker 写入，tier 记录档位）
-- 与云同步（每会员最多 3 台设备）。站长密钥未接入前这些表是空的：
-- 同步路由对匿名请求如实回答 401 auth_required。
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  google_sub TEXT NOT NULL,
  email TEXT,
  tier TEXT NOT NULL DEFAULT 'free',
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_data (
  user_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  progress_json TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, device_id)
);
