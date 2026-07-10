# 服务器部署执行文档

> **执行方式:** 将此文档内容粘贴给服务器上的 Claude Code，它会自动逐步完成部署。

---

## 一、环境安装

执行以下命令安装 PostgreSQL、Redis、Nginx：

```bash
sudo apt update
sudo apt install -y postgresql postgresql-contrib redis-server nginx
sudo systemctl start postgresql redis-server

# 创建数据库和用户
sudo -u postgres psql -c "CREATE USER ai_video WITH PASSWORD 'AV_2024_PG_Secure';"
sudo -u postgres psql -c "CREATE DATABASE ai_video OWNER ai_video;"

# 安装 PM2
npm install -g pm2
```

## 二、拉取代码

```bash
cd /opt
rm -rf ai-video
git clone https://gitee.com/allenjef/ai-video.git
cd ai-video
```

## 三、部署项目

```bash
# 安装依赖
pnpm install

# 生成 Prisma 客户端
npx prisma generate

# 创建数据库表
npx prisma db push

# 构建生产版本
pnpm build
```

## 四、配置 Nginx

```bash
sudo cp nginx/ai-video-ip.conf /etc/nginx/conf.d/ai-video.conf
sudo nginx -t && sudo nginx -s reload
```

## 五、启动服务

```bash
# 创建日志目录
mkdir -p /opt/ai-video/logs

# PM2 启动
pm2 start ecosystem.config.cjs
pm2 save
```

## 六、验证

```bash
# 检查服务状态
pm2 status

# 检查端口
netstat -tlnp | grep 3000

# 本地测试
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3000
```

返回 `200` 即部署成功。浏览器打开 `http://47.121.140.199` 访问。

## 七、阿里云安全组配置

去阿里云控制台 → ECS → 安全组 → 入方向，添加：

| 端口 | 协议 | 来源 |
|------|------|------|
| 80 | TCP | 0.0.0.0/0 |

## 八、常用运维命令

```bash
pm2 status                     # 查看服务状态
pm2 logs ai-video               # 查看日志
pm2 restart ai-video            # 重启
git pull && pnpm build && pm2 restart ai-video  # 更新并重启
```
