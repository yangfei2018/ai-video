#!/bin/sh
set -e

# === AI Video Studio Docker 入口 ===
# RUN_SEED=true   → 负责建表+种子（app 容器）
# RUN_SEED=false  → 只等数据库就绪（worker 容器）
# 默认 true

ROLE="${RUN_SEED:-true}"
echo "[entrypoint] 角色: ${ROLE}"

# --- 等 PostgreSQL 能连通 ---
echo "[entrypoint] 等待 PostgreSQL 就绪..."
until node -e "
const{PrismaClient}=require('@prisma/client');
new PrismaClient().\$connect().then(()=>{console.log('ok');process.exit(0)}).catch((e)=>{console.error('[entrypoint] db wait:', e.message);process.exit(1)});
"; do
  sleep 2
done
echo "[entrypoint] PostgreSQL 已就绪"

# --- prisma generate + db push（所有容器都跑，idempotent）---
echo "[entrypoint] prisma generate..."
npx prisma generate

echo "[entrypoint] prisma db push..."
npx prisma db push --accept-data-loss

# --- 种子（仅主容器）---
if [ "$ROLE" = "true" ]; then
  echo "[entrypoint] 写入商品种子..."
  npx tsx scripts/seed-products.ts
  echo "[entrypoint] 种子完成"
else
  echo "[entrypoint] Worker 容器，跳过种子，等待主容器完成初始化..."
  # 等商品表有数据（最多等 30s）
  for i in $(seq 1 15); do
    HAS=$(node -e "
const{PrismaClient}=require('@prisma/client');
new PrismaClient().product.count().then(c=>{console.log(c>0?'yes':'no');process.exit(0)});
" 2>/dev/null || echo "no")
    if [ "$HAS" = "yes" ]; then
      echo "[entrypoint] 商品数据已就绪"
      break
    fi
    echo "[entrypoint] 等待商品数据... (${i}/15)"
    sleep 2
  done
fi

echo "[entrypoint] 启动服务: $@"
exec "$@"
