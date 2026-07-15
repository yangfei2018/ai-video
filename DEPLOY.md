# AI Video Studio - 部署指南

## 前置条件

- **服务器**: 阿里云 ECS（CentOS 7+ / Alibaba Cloud Linux，建议 2核4G 以上）
- **域名**: 已备案域名，DNS 解析到 ECS 公网 IP
- **安全组**: 开放 80 (HTTP)、443 (HTTPS)、22 (SSH) 端口

---

## 一、环境安装

SSH 登录服务器后执行：

```bash
# 上传或直接在服务器上创建 server-setup.sh
bash scripts/server-setup.sh
```

这会自动安装 **Node.js 22、PostgreSQL、Redis、Nginx、PM2**，创建数据库和用户。

---

## 二、配置环境变量

```bash
cp .env.example .env.production
vim .env.production
```

必填项：

```env
# 数据库
DATABASE_URL="postgresql://ai_video:ai_video_2024@localhost:5432/ai_video"

# Redis
REDIS_URL="redis://localhost:6379"

# NextAuth
NEXTAUTH_SECRET="$(openssl rand -base64 32)"
NEXTAUTH_URL="https://your-domain.com"

# 阿里云 OSS（用于存储生成的视频和图片）
OSS_REGION="oss-cn-hangzhou"
OSS_ACCESS_KEY_ID="your-key"
OSS_ACCESS_KEY_SECRET="your-secret"
OSS_BUCKET="ai-video-prod"

# 微信支付（商户平台 https://pay.weixin.qq.com）
WECHAT_APP_ID="your-app-id"
WECHAT_PAY_MCH_ID="your-mch-id"
WECHAT_PAY_API_KEY="your-api-key"

# 支付宝（开放平台 https://open.alipay.com）
ALIPAY_APP_ID="your-app-id"
ALIPAY_PRIVATE_KEY="your-private-key"
ALIPAY_PUBLIC_KEY="alipay-public-key"

# AI 模型 API（视频 / 图片建议分 Key，便于方舟用量统计）
SEEDANCE_API_KEY="your-video-ark-key"
SEEDREAM_API_KEY="your-image-ark-key"
KLING_API_KEY="your-key"
JIMENG_API_KEY="your-key"
TONGYI_API_KEY="your-key"
```

---

## 三、部署应用

```bash
bash scripts/deploy.sh
```

脚本会依次完成：拉取代码 → 安装依赖 → 数据库迁移 → 构建项目 → 启动 PM2

---

## 四、配置 Nginx

```bash
cp nginx/ai-video.conf /etc/nginx/conf.d/
# 编辑域名
vim /etc/nginx/conf.d/ai-video.conf  # 替换 your-domain.com
nginx -t && nginx -s reload
```

---

## 五、配置 SSL 证书

```bash
bash scripts/setup-ssl.sh your-domain.com
```

---

## 六、导入种子数据

```bash
npx tsx scripts/seed.ts
```

---

## 七、常用运维命令

```bash
# 查看服务状态
pm2 status

# 查看日志
pm2 logs ai-video
pm2 logs ai-video-worker

# 重启服务
pm2 restart ai-video
pm2 restart ai-video-worker

# 重新部署
bash scripts/deploy.sh

# 数据库备份
pg_dump -U ai_video ai_video > backup_$(date +%Y%m%d).sql

# 查看端口占用
netstat -tlnp | grep -E '3000|6379|5432'
```

---

## 八、目录结构

```
/var/www/ai-video/
├── ai-video/           # 项目代码（Git 仓库）
├── logs/               # PM2 日志
│   ├── error.log
│   ├── out.log
│   ├── worker-error.log
│   └── worker-out.log
└── .env.production     # 生产环境变量
```

---

## 九、成本预估

| 项目 | 月费用 |
|------|--------|
| ECS 2核4G | ~¥100-200 |
| PostgreSQL (自建) | ¥0 |
| Redis (自建) | ¥0 |
| OSS 对象存储 | ~¥10-50 |
| AI API 调用 | ¥2000-5000 |
| 域名 | ~¥60/年 |
| SSL 证书 | ¥0 (Let's Encrypt) |
| **合计** | **~¥2200-5400/月** |
