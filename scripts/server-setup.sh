#!/bin/bash
# ============================================
# AI Video Studio - 阿里云 ECS 环境安装脚本
# 适用系统: CentOS 7+ / Alibaba Cloud Linux
# 执行方式: bash scripts/server-setup.sh
# ============================================

set -e

echo "========================================="
echo " AI Video Studio - 服务器环境安装"
echo "========================================="

# ---------- 1. 安装基础工具 ----------
echo ">>> [1/7] 安装基础工具..."
yum install -y curl wget git vim

# ---------- 2. 安装 Node.js 22 ----------
echo ">>> [2/7] 安装 Node.js 22..."
curl -fsSL https://rpm.nodesource.com/setup_22.x | bash -
yum install -y nodejs
npm install -g pnpm pm2

echo "Node.js: $(node -v)"
echo "pnpm: $(pnpm -v)"
echo "pm2: $(pm2 -v)"

# ---------- 3. 安装 PostgreSQL ----------
echo ">>> [3/7] 安装 PostgreSQL..."
yum install -y postgresql-server postgresql-contrib
postgresql-setup --initdb

# 配置 PostgreSQL 允许本地连接
sed -i 's/ident/md5/g' /var/lib/pgsql/data/pg_hba.conf
sed -i 's/peer/md5/g' /var/lib/pgsql/data/pg_hba.conf

systemctl enable postgresql
systemctl start postgresql

# 创建数据库和用户
su - postgres -c "psql -c \"CREATE USER ai_video WITH PASSWORD 'ai_video_2024';\""
su - postgres -c "psql -c \"CREATE DATABASE ai_video OWNER ai_video;\""
su - postgres -c "psql -c \"GRANT ALL PRIVILEGES ON DATABASE ai_video TO ai_video;\""

echo "PostgreSQL 安装完成"

# ---------- 4. 安装 Redis ----------
echo ">>> [4/7] 安装 Redis..."
yum install -y redis
systemctl enable redis
systemctl start redis

echo "Redis 安装完成"

# ---------- 5. 安装 Nginx ----------
echo ">>> [5/7] 安装 Nginx..."
yum install -y nginx
systemctl enable nginx

echo "Nginx 安装完成"

# ---------- 6. 创建应用目录 ----------
echo ">>> [6/7] 创建应用目录..."
mkdir -p /var/www/ai-video
mkdir -p /var/www/ai-video/logs
chown -R $USER:$USER /var/www/ai-video

# ---------- 7. 配置防火墙 ----------
echo ">>> [7/7] 配置防火墙..."
firewall-cmd --permanent --add-service=http 2>/dev/null || true
firewall-cmd --permanent --add-service=https 2>/dev/null || true
firewall-cmd --permanent --add-port=3000/tcp 2>/dev/null || true
firewall-cmd --reload 2>/dev/null || true

echo ""
echo "========================================="
echo " 环境安装完成!"
echo "========================================="
echo ""
echo "下一步:"
echo "  1. 克隆代码: git clone https://gitee.com/allenjef/ai-video.git /var/www/ai-video"
echo "  2. 配置环境变量: cp .env.example .env.production && vim .env.production"
echo "  3. 执行部署: bash scripts/deploy.sh"
echo ""
