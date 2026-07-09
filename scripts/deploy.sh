#!/bin/bash
# ============================================
# AI Video Studio - 部署脚本
# 执行方式: bash scripts/deploy.sh
# ============================================

set -e

APP_DIR="/var/www/ai-video"
PROJECT_DIR="$APP_DIR/ai-video"
LOG_DIR="$APP_DIR/logs"
ENV_FILE="$APP_DIR/.env.production"

echo "========================================="
echo " AI Video Studio - 部署"
echo "========================================="

# ---------- 1. 拉取代码 ----------
echo ">>> [1/6] 拉取最新代码..."
if [ -d "$PROJECT_DIR" ]; then
  cd "$PROJECT_DIR"
  git pull origin master
else
  cd "$APP_DIR"
  git clone https://gitee.com/allenjef/ai-video.git
  cd "$PROJECT_DIR"
fi

# ---------- 2. 环境变量 ----------
echo ">>> [2/6] 检查环境变量..."
if [ ! -f "$ENV_FILE" ]; then
  echo "错误: 请先创建 $ENV_FILE 文件"
  echo "参考 $PROJECT_DIR/.env.example"
  exit 1
fi
cp "$ENV_FILE" "$PROJECT_DIR/.env"

# ---------- 3. 安装依赖 ----------
echo ">>> [3/6] 安装依赖..."
pnpm install --frozen-lockfile
pnpm approve-builds sharp @prisma/client prisma @prisma/engines msgpackr-extract

# ---------- 4. 数据库迁移 ----------
echo ">>> [4/6] 数据库迁移..."
npx prisma generate
npx prisma db push

# ---------- 5. 构建项目 ----------
echo ">>> [5/6] 构建项目..."
pnpm build

# ---------- 6. 启动服务 ----------
echo ">>> [6/6] 启动 PM2 服务..."
pm2 delete ai-video 2>/dev/null || true
pm2 start ecosystem.config.cjs --env production
pm2 save
pm2 startup

echo ""
echo "========================================="
echo " 部署完成!"
echo "========================================="
echo ""
echo "服务状态:"
pm2 status
echo ""
echo "日志查看: pm2 logs ai-video"
echo "重启服务: pm2 restart ai-video"
echo ""
