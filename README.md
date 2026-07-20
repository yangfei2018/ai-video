# 亮极光 · AI 电商视频 / 图片

基于 Next.js 的电商向 AIGC 创作平台：文生/图生视频（Seedance）、文生/图生图（Seedream），含积分计费与个人中心。

> **给 AI Agent**：请先读根目录 [AGENTS.md](./AGENTS.md)，再改代码。

## 快速开始

```bash
pnpm i          # 或 npm i
cp .env.example .env
# 编辑 .env：至少 NEXTAUTH_SECRET、NEXTAUTH_URL
# 真生成还需 REDIS_URL、SEEDANCE_API_KEY / SEEDREAM_API_KEY

npm run setup:local   # 可选：Docker Postgres + 迁移
npm run dev

# 另开终端
node worker/video-worker.mjs
node worker/image-worker.mjs
```

打开 [http://localhost:3000](http://localhost:3000)。

## 主要页面

| 路径 | 说明 |
|------|------|
| `/create` | 视频创作（润色覆盖输入框，原文投稿） |
| `/create/image` | 图片创作 |
| `/pricing` | 计费中心 |
| `/dashboard/profile` | 个人中心 |
| `/templates` | 模板 |

## 文档

| 文档 | 内容 |
|------|------|
| [AGENTS.md](./AGENTS.md) | AI/协作者入口：约束、目录、验收 |
| [docs/architecture.md](./docs/architecture.md) | 架构与生成时序 |
| [docs/image-generation.md](./docs/image-generation.md) | 图片模块 |
| [docs/billing-deploy.md](./docs/billing-deploy.md) | 计费上线任务卡 |
| [docs/payment-integration-guide.md](./docs/payment-integration-guide.md) | 支付对接 |

## 生产进程

见 `ecosystem.config.cjs`：

- `ai-video` — Next
- `ai-video-worker` — 视频队列
- `ai-video-image-worker` — 图片队列

## 常用脚本

```bash
npm run db:migrate
npm run db:seed:products
npm run build
npx tsc --noEmit -p tsconfig.json
```

环境变量说明见 `.env.example`，**不要**把真实密钥提交进仓库。
