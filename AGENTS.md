# AGENTS.md — AI 协作入口

给 Codex / Cursor / Claude Code 等 Agent 的项目地图与硬约束。改代码前先读本文件；细节再跟进 `docs/`。

## 项目是什么

电商向 AI 视频 / 图片创作平台（产品对标 wocreate.ai）。  
品牌名「亮极光」：UI 用青薄荷系 CTA，**不要**用默认紫/靛配色，也不要照抄竞品荧光绿。

技术栈：Next.js 16（App Router）· React 19 · Prisma · PostgreSQL · Redis/BullMQ · NextAuth · 火山方舟（Seedance / Seedream / 豆包 Chat）。

## 关键链路（必读）

```text
创作页 UI
  → POST /api/ai/enhance-prompt（可选：AI 润色，中文轻改，覆盖输入框）
  → POST /api/ai/generate
       · 视频：原文直投 Seedance（不再静默英译、不再套英文规则模板）
       · 积分：calcVideoCredits(model, resolution, duration) — 2.0 按时长×分辨率；Fast×0.7 / Mini×0.5；无 4K
       · 默认：15s · 480P · 9:16
       · 图生视频：可传多张参考图 imageUrls（最多 9；2+ 张时 role=reference_image）
         提示词用「图片1」「图片2」指代；多图仅 Seedance 2.0
       · 图片：原文直投 Seedream / GPT Image
  → Prisma AIGeneration + BullMQ
  → worker/video-worker.mjs 或 worker/image-worker.mjs
  → 方舟 API → 落盘/OSS → 更新任务状态
```

历史列表：右侧只对**处理中的那一张卡片**盖 `GenerationMask`，不要整栏遮罩。卡片上方展示提示词摘要（与图片页一致）。

## 硬约束

1. **生成投稿保留用户原文**（中/英均可）。禁止在 `/api/ai/generate` 里再做中→英静默翻译。
2. **AI 润色**（视频）：轻量润色、尽量保结构/口播/约束；结果**覆盖**商品描述输入框，不另开双栏分镜结果。
3. **品牌色**：用 `var(--brand-g1)` / `--brand-g2` / `--brand-active`；GenerationMask 等同理。
4. **密钥**：只写 `.env`，禁止提交真实 Key、大样片（`public/*.mp4`）、`tmp/`。
5. **线上已有 Postgres/Redis** 时：按 `docs/billing-deploy.md` 等任务卡执行；不要擅自 `docker compose` 覆盖线上库。
6. **本地开发**常无真实库：可走内存 / `dev-store`；需要库时用 `npm run setup:local`。
7. 只改任务相关文件；不要顺手大重构、不要乱改无关 markdown（用户未要求时）。

## 目录地图

| 路径 | 用途 |
|------|------|
| `src/app/(main)/create/page.tsx` | 视频创作 |
| `src/app/(main)/create/image/page.tsx` | 图片创作 |
| `src/app/(main)/pricing/**` | 计费中心（套餐/充值/明细/订单） |
| `src/app/(main)/dashboard/**` | 个人中心 / 资产 / 生成记录 |
| `src/app/api/ai/generate/route.ts` | 创建任务入队 |
| `src/app/api/ai/enhance-prompt/route.ts` | 视频提示词润色 |
| `src/app/api/ai/enhance-image-prompt/route.ts` | 图片提示词润色 |
| `src/lib/ai/llm-enhancer.ts` | 润色 LLM；`translateToEnglish` 仅可选 sync，生成主路径不用 |
| `src/lib/ai/seedance*.ts` / `shared/seedance-config.mjs` | Seedance 模型映射（TS/Worker 需同步） |
| `src/lib/ai/seedream*.ts` / `shared/seedream-config.mjs` | Seedream 配置 |
| `src/components/create/create-shell.tsx` | 左栏表单 + 右栏历史壳（注意左栏滚动：`min-h-0`） |
| `src/components/create/generation-mask.tsx` | 单卡片生成蒙层 |
| `worker/video-worker.mjs` | 视频 Worker |
| `worker/image-worker.mjs` | 图片 Worker |
| `ecosystem.config.cjs` | PM2：`ai-video` / `ai-video-worker` / `ai-video-image-worker` |
| `prisma/` | Schema 与 migrations |
| `docs/` | 运维与模块说明（见下） |

## 本地开发

```bash
# 依赖
pnpm i   # 或 npm i

# 环境：复制并按需填写
cp .env.example .env

# 可选：Docker 起 Postgres（+ 迁移）
npm run setup:local
# 或仅
npm run db:up && npx prisma migrate deploy && npx prisma generate

# Web
npm run dev

# Worker（另开终端；需 REDIS_URL + 对应 API Key）
node worker/video-worker.mjs
node worker/image-worker.mjs
```

最低可玩：`NEXTAUTH_SECRET`、`NEXTAUTH_URL`；真生成还需 `REDIS_URL`、`SEEDANCE_API_KEY` / `SEEDREAM_API_KEY`，以及生产向 `DATABASE_URL`。

## 改完怎么验

```bash
npx tsc --noEmit -p tsconfig.json
npm run lint   # 若环境可用
```

手测（按改动范围）：

- [ ] `/create`：润色覆盖输入框；生成后历史只罩当前卡片；有提示词摘要  
- [ ] `/create/image`：生成 / 润色正常  
- [ ] 任务状态会更新；Worker 日志无投稿英译逻辑  
- [ ] 计费相关改动：见 `docs/billing-deploy.md` 验收项  

## 文档索引

| 文档 | 何时读 |
|------|--------|
| [docs/architecture.md](docs/architecture.md) | 改生成/队列/Worker |
| [docs/wocreate-ecommerce-template-analysis.md](docs/wocreate-ecommerce-template-analysis.md) | 沃创电商模板原理与实现建议（分析稿） |
| [docs/image-generation.md](docs/image-generation.md) | 改图片模块 |
| [docs/billing-deploy.md](docs/billing-deploy.md) | 线上计费/个人中心部署 |
| [docs/payment-integration-guide.md](docs/payment-integration-guide.md) | 真实支付 |
| [docs/image-generation-deploy.md](docs/image-generation-deploy.md) | 图片能力上线 |
| `.claude/skills/ecommerce-ad/SKILL.md` | 电商广告分镜文案 |

## 给 Agent 的默认工作方式

1. 先定位文件，再小范围改；对照本文件硬约束。  
2. 生成链路改动：同时检查 API 与对应 Worker / `shared/*-config.mjs`。  
3. 用户未要求时：不 commit、不 push、不改 git 配置。  
4. 回复用户用简体中文（若用户规则要求）。  
5. 商业 PDF / `docs/business/` 非代码任务不要默认通读。
