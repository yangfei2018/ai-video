# CLAUDE.md — 项目上下文

给 Claude Code 会话的项目地图 + 硬约束。新会话加载本文件即可，不需要重复探索代码库。

## 项目是什么

AI 视频/图片创作平台（对标 wocreate.ai），品牌「亮极光」，青薄荷系 CTA 配色。

**技术栈**：Next.js 16 (App Router) · React 19 · Prisma · PostgreSQL · Redis/BullMQ · NextAuth · 火山方舟 (Seedance/Seedream/豆包 Chat) · PM2 三进程

## 进程架构

| 进程 | 入口 | 职责 |
|------|------|------|
| `ai-video` | `next start` | Web, Auth, API, 入队 |
| `ai-video-worker` | `worker/video-worker.mjs` | 视频队列, Seedance API |
| `ai-video-image-worker` | `worker/image-worker.mjs` | 图片队列, Seedream/GPT Image |

密钥在 `.env` 根目录，三个进程都从这里读。`pm2 restart all` 重启全部。

## 核心数据流

```
用户输入 → AI润色(可选) → POST /api/ai/generate → Prisma + BullMQ → Worker → 方舟API → 落盘 → 更新状态

视频：原文直投 Seedance，不静默英译，不套英文规则模板
图片：原文直投 Seedream / GPT Image
积分：calcVideoCredits(model, resolution, duration)
图生视频：支持多张参考图 imageUrls（最多9张，2+张时 role=reference_image）
```

## 硬约束

1. **生成投稿保留用户原文**（中/英均可），不在 generate API 做中→英翻译
2. **AI 润色**：轻量中文改，结果覆盖输入框，不另开双栏
3. **品牌色**：`var(--brand-g1/g2/active)`，不用默认紫/靛
4. **密钥**只写 `.env`，禁止提交真实 Key
5. 线上已有 Postgres/Redis — 不要 docker compose 覆盖
6. 只改任务相关文件，不顺手大重构

## 关键文件地图

```
src/app/(main)/create/page.tsx          # 视频创作页
src/app/(main)/create/image/page.tsx    # 图片创作页
src/app/(main)/pricing/**               # 计费中心
src/app/(main)/dashboard/**             # 个人中心/生成记录
src/app/api/ai/generate/route.ts        # 创建任务入队
src/app/api/ai/enhance-prompt/route.ts  # 视频提示词润色
src/app/api/ai/enhance-image-prompt/route.ts  # 图片提示词润色
src/app/api/ai/tasks/route.ts           # 任务列表 + 批量删除
src/app/api/ai/task/[id]/route.ts       # 单任务查询 + 删除
src/lib/ai/llm-enhancer.ts             # 润色/翻译 LLM 调用
src/lib/ai/seedance-config.ts          # Seedance 模型映射 (TS)
src/lib/ai/seedream-config.ts          # Seedream 模型映射 (TS)
shared/seedance-config.mjs             # Seedance 模型映射 (Worker)
shared/seedream-config.mjs             # Seedream 模型映射 (Worker)
src/components/create/create-shell.tsx  # 左栏表单 + 右栏历史壳
src/components/create/model-picker.tsx  # 模型选择下拉
src/components/create/generation-mask.tsx  # 生成进度蒙层
worker/video-worker.mjs                # 视频 Worker
worker/image-worker.mjs                # 图片 Worker
ecosystem.config.cjs                   # PM2 配置
prisma/                                # Schema + migrations
docs/                                  # 运维文档
```

**重要**：seedance/seedream 的模型 ID 配置在 `src/lib/ai/` 和 `shared/` 两份，改一处必须同步改另一处。

## 常用操作

```bash
# 部署最新代码
git pull
npx prisma generate && npx prisma db push
npx next build
pm2 startOrReload ecosystem.config.cjs

# 模板运维
npx tsx scripts/templates-cli.ts status
npx tsx scripts/templates-cli.ts seed-demo

# 批量商品导入
npx tsx scripts/seed-products.ts

# LLM 诊断
node scripts/test-llm.mjs
```

## 文档索引

- `docs/architecture.md` — 事件流、Worker、双份配置
- `docs/billing-deploy.md` — 计费/个人中心上线
- `docs/image-generation-deploy.md` — 图片能力上线
- `docs/templates/ops.md` — 模板运维
- `docs/templates/cover-images.md` — 封面图管理
- `docs/payment-integration-guide.md` — 真实支付
- `AGENTS.md` — 更完整的 Agent 约束与流程说明
