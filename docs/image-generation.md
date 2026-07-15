# 图片生成模块运维说明

> **线上待办 / 给服务器 AI 执行**：见 [image-generation-deploy.md](./image-generation-deploy.md)（含可复制任务卡）。

## 能力概览

- 文生图 / 图生图：`/create/image`
- 主模型：火山方舟 **Seedream**（`POST /api/v3/images/generations`）
- 可选：`GPT Image 2`（`OPENAI_BASE_URL` + `OPENAI_API_KEY` 聚合接入）
- AI 润色：`POST /api/ai/enhance-image-prompt`

## 环境变量

| 变量 | 说明 |
|------|------|
| `SEEDREAM_API_KEY` | **推荐**：图片专用方舟 Key（与视频分账） |
| `SEEDANCE_API_KEY` | 视频专用；未配 `SEEDREAM_API_KEY` 时图片会回退到此 Key |
| `ARK_API_KEY` | 可选中间回退 / LLM 独立 Key |
| `SEEDREAM_MODEL` | 默认 `doubao-seedream-4-0-250828`，以控制台为准 |
| `SEEDREAM_CREDITS_PER_TASK` | 单张积分，默认 2 |
| `OPENAI_API_KEY` | GPT Image 必填 |
| `OPENAI_BASE_URL` | 聚合平台 base（含 `/v1`） |
| `GPT_IMAGE_CREDITS_PER_TASK` | 默认 8 |

## 数据库

`AIGeneration.outputImageUrl` 需已迁移：

```bash
npx prisma db push
# 或
npx prisma migrate dev --name add_output_image_url
```

## 进程

```bash
# 本地
node worker/image-worker.mjs

# 生产 PM2（ecosystem.config.cjs）
pm2 start ecosystem.config.cjs
# 含：ai-video / ai-video-worker / ai-video-image-worker
```

## 验收清单

1. `/create/image` 文生图成功，历史侧栏出现缩略图
2. 图生图上传参考图后可出变体
3. 积分按「单价 × 条数」扣除；失败/删除幂等退款
4. `/dashboard/generations` 可筛「图片」并预览下载
5. 视频 `/create` 流程不受影响
6. image-worker 与 video-worker 并行运行

## 模型说明（国内）

- Seedream：方舟官方，推荐默认
- GPT Image 2：无国内官方直连，需 Azure 国际版或 API 聚合（OpenAI 兼容）
