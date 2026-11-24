# 亮极光 · AI 电商视频 / 图片

基于 Next.js 的电商向 AIGC 创作平台：文生/图生视频（Seedance）、文生/图生图（Seedream），含积分计费与个人中心。

> **给 AI Agent**：请先读根目录 [AGENTS.md](./AGENTS.md)，再改代码。

## 界面

下面是本地 Docker 跑起来后的未登录界面（`ai-video-app`、视频/图片 Worker、Postgres、Redis）。创作页里的商品描述是演示文案，只填在输入框里，没有提交生成，所以右侧历史是空的。

### 首页

落地页。品牌名是「AI 视频工坊」，从这里进入创作或模板市场。页头标明接入 Seedance、可灵、即梦、通义万相。

![首页](docs/screenshots/01-home.png)

### 模板市场

按品类（美妆、服饰、3C、食品等）和场景（产品演示、真实种草、痛点解决等）筛选电商模板。卡片上的「一键填入创作页」会把模板带进创作流程。

![模板市场](docs/screenshots/02-templates.png)

### 视频创作

左侧选模型和档位（省积分 480P、快速测款 720P、高清终稿 1080P），支持文生视频和图生视频。提示词可以「AI 润色」或按带货结构做「导演重写」，点生成时仍按输入框里的原文提交。底部是时长、分辨率、画幅和本次消耗积分。

![视频创作](docs/screenshots/03-create-video.png)

### 图片创作

同一套创作壳，模型换成 Seedream。支持文生图、图生图，可调分辨率、画幅和生成条数。

![图片创作](docs/screenshots/04-create-image.png)

### 计费中心

订阅按月/季/年。截图里的月付是：入门体验版 ¥99 / 150 积分，标准版 ¥299 / 550 积分，专业版 ¥699 / 1300 积分，另有企业定制。条数按默认成片估算，实际扣分以生成参数为准。

![计费中心](docs/screenshots/05-pricing.png)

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
