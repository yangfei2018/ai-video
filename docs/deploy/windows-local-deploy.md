# Windows 11 本地部署 · AI Video Studio（Docker 一键方案）

> **给用户**：装好 Docker Desktop → 配好 `.env` → `docker compose up -d` → 浏览器打开 `http://localhost:3000`。
> **给 AI**：下面第 0 节是任务卡，整段复制即可执行。

---

## 0. 给 AI 的任务卡（复制即用）

```text
请按 D:\ai-video\docs\deploy\windows-local-deploy.md 在 Windows 11 上完成 Docker 部署。
工作目录：D:\ai-video（以实际项目目录为准）。

按顺序执行：
1) 确认 Docker Desktop 已安装并启动（docker ps 能跑）
2) 确认 .env 文件存在且 API Key 已填写（SEEDANCE_API_KEY、SEEDREAM_API_KEY 必填）
3) docker compose build
4) docker compose up -d
5) docker compose ps — 确认 5 个容器都 Up
6) docker compose logs app — 确认 entrypoint 完成、Next.js 已启动
7) 打开 http://localhost:3000 验证页面正常

如果构建失败，把完整错误贴出来，不要自己改业务代码。
```

---

## 1. 你需要准备什么

### 1.1 软件

| 软件 | 怎么装 | 验证命令 |
|------|--------|----------|
| **Docker Desktop** | [docker.com](https://www.docker.com/products/docker-desktop/) 下载，安装时勾选 WSL2 | `docker ps` |
| **Git** | `winget install Git.Git` 或 [git-scm.com](https://git-scm.com) | `git --version` |

Node.js 和 pnpm **不需要装**——全在 Docker 镜像里。

### 1.2 火山方舟 API Key

必须有一个可用的火山方舟 API Key（用来调 Seedance/Seedream），把 Key 填到 `.env` 里。

---

## 2. 启动（3 步）

### 步骤 1：克隆 + 配环境

```powershell
git clone <你的仓库地址> D:\ai-video
cd D:\ai-video
copy .env.example .env
```

编辑 `.env`，**最少填这 2 个**（其余保持默认）：

```env
SEEDANCE_API_KEY="你的火山方舟 Key"
SEEDREAM_API_KEY="你的火山方舟 Key"
```

> `DATABASE_URL` 和 `REDIS_URL` 不用改——docker-compose 会自动覆盖为容器内地址。

### 步骤 2：构建镜像

```powershell
docker compose build
```

首次构建 3~5 分钟，后续秒级（Docker 缓存）。

### 步骤 3：启动

```powershell
docker compose up -d
```

等 10~20 秒，容器会自动完成建表 + 写商品。

```powershell
# 确认 5 个容器都在跑
docker compose ps
```

预期输出 5 个 `Up`：postgres、redis、app、video-worker、image-worker。

---

## 3. 打开浏览器

```
http://localhost:3000
```

| 页面 | 预期 |
|------|------|
| `/` 首页 | 视频创作页 |
| `/pricing` | ¥99 / ¥299 / ¥699 三档 |
| `/create/image` | 图片创作页 |
| `/login` | 登录/注册 |

---

## 4. 日常使用

```powershell
# 启动
docker compose up -d

# 查看日志
docker compose logs -f app

# 停止
docker compose down

# 彻底重置（清空数据库 + 生成文件）
docker compose down -v
```

---

## 5. 跟云服务器的关系

- **完全独立**：Docker 里的 PostgreSQL/Redis 是全新的空库，跟阿里云上的数据互不影响。
- **云端数据不动**：不会删库、不会 migrate reset。
- **后续上云**：本地验证满意 → 推代码 → 云服务器 `git pull && pnpm build && pm2 restart all`。

---

## 6. 常见问题

| 现象 | 处理 |
|------|------|
| `docker ps` 报错 | Docker Desktop 没启动（右下角托盘） |
| 构建失败 `sharp` | 在 Dockerfile 里加 `RUN pnpm rebuild sharp` |
| 注册收不到验证码 | SMTP 没配，可以不管——用已有账号登录测试 |
| `prisma db push` 超时 | 等 10 秒自动重试，entrypoint 内置重试逻辑 |
| 端口 3000 被占用 | 改 `.env` 里加 `PORT=3001`，或关掉占用的程序 |
| Worker 连不上 Redis | 正常情况下等几秒自动恢复 |

---

## 7. 架构概览

```
docker compose up -d
├── postgres:16-alpine     ← 数据库（数据卷持久化）
├── redis:7-alpine         ← 队列/缓存（数据卷持久化）
├── app (Next.js)          ← :3000 Web 服务
├── video-worker           ← 视频生成队列Worker
└── image-worker           ← 图片生成队列Worker

所有容器共享网络，app/worker 通过服务名 postgres/redis 访问基础设施。
首次启动时 app 容器自动建表 + 写商品种子，worker 等主容器完成后再启动。
```
