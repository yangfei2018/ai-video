# 图片创作模块 · 线上待办任务卡

> **目标读者**：在服务器上协助部署的 AI Agent 或运维。  
> **工作目录**：默认 `/opt/ai-video`（以实际路径为准）。  
> **原则**：只做本清单内事项；不要改无关配置；密钥只写入 env，不要提交到 Git；执行后按「验收」回报结果。

---

## 0. 给服务器 AI 的一句话任务卡（整段复制）

```text
请阅读并严格按仓库文档 docs/image-generation-deploy.md 完成本项目「图片创作模块」上线待办。
工作目录：/opt/ai-video（若路径不同以实际部署目录为准）。

按顺序做完这些事，每步记录成功/失败：
1) 确认代码已包含图片模块（存在 worker/image-worker.mjs、src/app/(main)/create/image/page.tsx、prisma schema 含 outputImageUrl）。若代码未更新，先 git pull / 按现有部署流程拉最新代码并构建。
2) 在生产环境文件（.env 或 .env.production，以项目实际加载的为准）写入 SEEDREAM_API_KEY=<用户提供的新方舟图片 Key>。不要把 Key 打印到日志或聊天全文。若用户尚未把 Key 发给你，先停在这一步并询问。视频继续用已有 SEEDANCE_API_KEY，不要覆盖。
3) 数据库：执行 npx prisma generate，再执行 npx prisma db push（或对已有迁移库执行 npx prisma migrate deploy）。目标字段：AIGeneration.outputImageUrl。
4) 构建：按项目现有方式 npm run build / pnpm build（勿臆造脚本名，先看 package.json）。
5) PM2：ecosystem.config.cjs 应含 ai-video-image-worker。执行 pm2 startOrReload ecosystem.config.cjs（或等价：确保 ai-video、ai-video-worker、ai-video-image-worker 三进程都在跑）。image-worker 必须能读到 SEEDREAM_API_KEY（与主站同一 .env 加载方式）。
6) 验收：pm2 list 确认三进程 online；curl 或浏览器确认 /create/image 可访问；必要时 DRY_RUN 不要随便开。完成后报告：代码版本/分支、是否写入 SEEDREAM_API_KEY（只说已配置/未配置，勿回显 Key）、DB 字段是否存在、pm2 三进程状态、已知问题。

禁止：删除数据库、改 SEEDANCE_API_KEY、force push、把密钥写进仓库文件并 commit。
```

---

## 1. 背景（给人看）

图片创作代码已在仓库落地，但**服务器侧通常还有这些未完成项**：

| 状态 | 事项 | 说明 |
|------|------|------|
| 待你操作 | 部署最新代码 | 含 `/create/image`、image-worker、API 分流等 |
| 待你操作 | 配置 `SEEDREAM_API_KEY` | 新申请的图片专用方舟 Key，与视频 Key 分开统计 |
| 待你操作 | 数据库加字段 | `AIGeneration.outputImageUrl` |
| 待你操作 | 启动 `ai-video-image-worker` | PM2 第三进程 |
| 待你操作 | 重启主站 | 加载新路由与 env |
| 可选 | 配置 GPT Image | `OPENAI_API_KEY` + `OPENAI_BASE_URL`（暂不配则只用 Seedream） |
| 可选 | 核对 Seedream 模型 ID | 与方舟控制台一致 |

本地开发若已跑通，仍需在**生产环境重复上述步骤**。

---

## 2. 环境变量清单

写入生产 `.env` / `.env.production`（以线上实际加载文件为准）。

### 必做（图片主路径）

```bash
# 图片专用方舟 Key（与视频分账；不要回显到日志）
SEEDREAM_API_KEY="你的新方舟图片 Key"

# 视频保持原样，不要改成图片 Key
# SEEDANCE_API_KEY="视频用 Key"
```

Key 解析优先级（图片）：`SEEDREAM_API_KEY` → `ARK_API_KEY` → `SEEDANCE_API_KEY`。  
**强烈建议务必写 `SEEDREAM_API_KEY`**，否则会落到视频 Key，分账失效。

### 建议核对（一般可不动）

```bash
# 模型 endpoint，以方舟控制台开通的为准
# SEEDREAM_MODEL="doubao-seedream-4-0-250828"
# SEEDREAM_MODEL_45="doubao-seedream-4-5-251128"
# SEEDREAM_CREDITS_PER_TASK="2"
```

### 可选（Phase 2 GPT Image，可跳过）

```bash
# OPENAI_API_KEY="..."
# OPENAI_BASE_URL="https://your-proxy.example.com/v1"
# GPT_IMAGE_MODEL="gpt-image-2"
# GPT_IMAGE_CREDITS_PER_TASK="8"
```

---

## 3. 数据库

目标：表 `AIGeneration` 存在可空列 `outputImageUrl`（TEXT）。

推荐命令（生产）：

```bash
cd /opt/ai-video
npx prisma generate
npx prisma db push
```

若团队已用 migrate 工作流且仓库内有迁移目录：

```bash
npx prisma generate
npx prisma migrate deploy
```

仓库内迁移文件参考：

- `prisma/migrations/20260715150000_add_output_image_url/migration.sql`
- 内容等价于：`ALTER TABLE "AIGeneration" ADD COLUMN IF NOT EXISTS "outputImageUrl" TEXT;`

验证（任选）：

```bash
# PostgreSQL 示例
psql "$DATABASE_URL" -c '\d "AIGeneration"'
# 或
psql "$DATABASE_URL" -c "SELECT column_name FROM information_schema.columns WHERE table_name='AIGeneration' AND column_name='outputImageUrl';"
```

应能看到 `outputImageUrl`。

---

## 4. 构建与进程

```bash
cd /opt/ai-video
# 先确认依赖与脚本
cat package.json | head -n 80

# 按项目现有方式构建，例如：
npm run build
# 或 pnpm build / yarn build
```

PM2（`ecosystem.config.cjs` 已声明三个 app）：

| 进程名 | 脚本 | 作用 |
|--------|------|------|
| `ai-video` | Next start | Web |
| `ai-video-worker` | `worker/video-worker.mjs` | 视频队列 |
| `ai-video-image-worker` | `worker/image-worker.mjs` | **图片队列（本次必须上线）** |

```bash
pm2 startOrReload ecosystem.config.cjs
# 或分步：
# pm2 restart ai-video
# pm2 restart ai-video-worker
# pm2 start ecosystem.config.cjs --only ai-video-image-worker   # 首次
# pm2 restart ai-video-image-worker

pm2 list
pm2 logs ai-video-image-worker --lines 50
```

日志里应出现类似：`图片生成 Worker 已启动`。  
image-worker 会自动读项目根目录 `.env`（与 video-worker 相同加载逻辑）。

**重要**：若密钥只写在 `.env.production` 而 Worker 只读 `.env`，需把 `SEEDREAM_API_KEY` 同步到 Worker 实际读取的文件，或改为与现网视频 Key 相同的存放方式。

---

## 5. 代码侧应已存在的文件（拉代码后自检）

| 路径 | 用途 |
|------|------|
| `src/app/(main)/create/image/page.tsx` | 图片创作页 |
| `worker/image-worker.mjs` | 图片 Worker |
| `src/lib/ai/seedream.ts` | Seedream 适配器 |
| `src/lib/queue/index.ts` | 含 `imageQueue` |
| `ecosystem.config.cjs` | 含 `ai-video-image-worker` |
| `prisma/schema.prisma` | 含 `outputImageUrl` |

若缺失 → **先更新代码再继续**，不要只配环境。

---

## 6. 验收清单（给 AI 勾选回报）

- [ ] `SEEDREAM_API_KEY` 已写入生产 env（勿回显值）
- [ ] `AIGeneration.outputImageUrl` 列存在
- [ ] `npx prisma generate` 已执行
- [ ] 前端构建成功
- [ ] `pm2 list`：`ai-video` / `ai-video-worker` / `ai-video-image-worker` 均为 online
- [ ] 页面 `/create/image` 可打开（登录态）
- [ ] 文生图提交后任务进入 processing → completed，侧栏出现图
- [ ] `/dashboard/generations` 可用「图片」筛选
- [ ] `/create` 视频创作仍正常（回归）

失败排查优先看：

```bash
pm2 logs ai-video-image-worker --lines 100
# 常见：Key 未加载、模型 ID 未开通、积分不足、Redis 连不上、公网图 URL 校验失败（图生图）
```

---

## 7. 完成后应向用户报告的格式

```text
【图片模块上线结果】
- 代码：已更新 / 未更新（分支或 commit：…）
- SEEDREAM_API_KEY：已配置 / 未配置（缺 Key，已询问用户）
- 数据库 outputImageUrl：已有 / 刚添加 / 失败（原因）
- PM2：ai-video=… ; ai-video-worker=… ; ai-video-image-worker=…
- 冒烟：/create/image … ；生成一次：成功/失败（错误摘要）
- 遗留问题：…
```

---

## 8. 明确不做（除非用户另开任务）

- 不配置、不通调 GPT Image（可跳过）
- 不改视频计费、不改 SEEDANCE_API_KEY
- 不跑旧的非幂等 `scripts/seed.ts` 灌模板（模板另见 `docs/templates/ops.md`）
- 不把真实 Key commit 进仓库

---

## 9. 相关文档

- 功能说明：[`docs/image-generation.md`](./image-generation.md)
- 模板运维：[`docs/templates/ops.md`](./templates/ops.md)
- 部署总览：[`DEPLOY.md`](../DEPLOY.md)
