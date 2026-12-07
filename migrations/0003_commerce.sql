-- 支付（Waffo）订单与计划表：购买入口开放后由支付回调写入；在此之前为空表，
-- /api/pay/* 对一切请求如实回答 503 payment_not_connected。
CREATE TABLE IF NOT EXISTS waffo_orders (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  plan_id TEXT NOT NULL,
  status TEXT NOT NULL,
  amount_cny REAL,
  provider_ref TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS waffo_plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price_cny REAL NOT NULL,
  billing_period TEXT NOT NULL,
  entitlements_json TEXT NOT NULL
);
