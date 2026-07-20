# 架构速览

面向开发者与 AI Agent。细节以代码为准。

## 进程

| 进程 | 入口 | 职责 |
|------|------|------|
| Web | `next start` / `next dev` | 页面、Auth、API、入队 |
| Video Worker | `worker/video-worker.mjs` | 消费视频队列，调 Seedance，落盘/OSS |
| Image Worker | `worker/image-worker.mjs` | 消费图片队列，调 Seedream / GPT Image |

生产用 `ecosystem.config.cjs`（PM2）同时管三个进程。密钥在项目根 `.env`，Worker 启动时自行加载。

## 视频生成时序

```mermaid
sequenceDiagram
  participant UI as Create UI
  participant API as /api/ai/generate
  participant DB as Postgres
  participant Q as Redis BullMQ
  participant W as video-worker
  participant Ark as Seedance API

  UI->>API: prompt(原文) + model + params
  Note over API: 不英译、不套英文模板
  API->>DB: AIGeneration pending
  API->>Q: generate-video
  API-->>UI: taskId
  W->>DB: processing
  W->>Ark: content + ratio/duration/resolution
  Ark-->>W: succeeded + video URL
  W->>DB: completed + outputVideoUrl
  UI->>API: poll /api/ai/task/:id
```

可选前置：`POST /api/ai/enhance-prompt` 仅做中文轻量润色并写回输入框；与生成解耦。

## 图片生成

- UI：`/create/image`
- API：同一 `POST /api/ai/generate`，`type` 为 `text2image` / `image2image`
- Worker：`image-worker.mjs`
- 说明：`docs/image-generation.md`

## 配置双份同步

模型 ID / 默认分辨率等存在两处，改一处必须改另一处：

- TypeScript：`src/lib/ai/seedance-config.ts`、`seedream-config.ts`
- Worker：`shared/seedance-config.mjs`、`shared/seedream-config.mjs`

## 数据与队列

- Prisma：`AIGeneration`、`User`、积分/订单相关表  
- 开发无库：部分能力走 `src/lib/dev-store`  
- 队列：`src/lib/queue` → BullMQ，依赖 `REDIS_URL`

## 计费

套餐 / 充值 / 明细 / 订单：`/pricing/**`  
上线步骤：`docs/billing-deploy.md`（线上已有 DB/Redis，勿乱起 Docker）。

## UI 壳

创作页共用 `CreateShell`：左栏参数（内部滚动），右栏历史。  
左栏滚动失效时优先查 flex 高度链是否缺 `min-h-0`（见 `create-shell.tsx`）。
