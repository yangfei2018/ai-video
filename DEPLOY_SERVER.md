# 服务器部署执行文档

> **执行方式:** 将此文档内容粘贴给服务器上的 Claude Code，它会自动逐步完成部署。
> **已执行过的步骤会自动跳过，不会重复或覆盖。**

---

## 一、环境安装（已装则自动跳过）

依次执行以下命令，不用管报错：

```bash
sudo apt update
sudo apt install -y postgresql postgresql-contrib redis-server nginx 2>&1 || true
sudo systemctl start postgresql redis-server 2>&1 || true

# 创建数据库用户（用户已存在会报错，忽略）
sudo -u postgres psql -c "CREATE USER ai_video WITH PASSWORD 'AV_2024_PG_Secure';" 2>/dev/null || true

# 创建数据库（已存在会报错，忽略）
sudo -u postgres psql -c "CREATE DATABASE ai_video OWNER ai_video;" 2>/dev/null || true

# 安装 PM2（已装会提示 already installed）
npm install -g pm2 2>&1 || true
```

## 二、拉取/更新代码

```bash
cd /opt

# 如果已经有 ai-video 目录，直接更新
if [ -d "ai-video" ]; then
  cd ai-video && git stash && git pull origin master
else
  git clone https://gitee.com/allenjef/ai-video.git && cd ai-video
fi
```

## 三、部署项目

```bash
pnpm install
npx prisma generate
npx prisma db push
pnpm build
```

## 四、配置 Nginx（覆盖旧的没事）

```bash
sudo cp nginx/ai-video-ip.conf /etc/nginx/conf.d/ai-video.conf
sudo nginx -t && sudo nginx -s reload
```

## 五、启动/重启服务

```bash
mkdir -p /opt/ai-video/logs

# 如果 PM2 已有 ai-video，删掉重启；没有则新建
pm2 delete ai-video 2>/dev/null || true
pm2 delete ai-video-worker 2>/dev/null || true
pm2 start ecosystem.config.cjs
pm2 save
```

## 六、验证

```bash
pm2 status
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3000
```

返回 `200` 即成功。浏览器打开 `http://47.121.140.199`。

## 七、阿里云安全组

阿里云控制台 → ECS → 安全组 → 入方向，确认有：

| 端口 | 协议 | 来源 |
|------|------|------|
| 80 | TCP | 0.0.0.0/0 |
| 22 | TCP | 0.0.0.0/0 |
