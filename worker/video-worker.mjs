/**
 * 视频生成 Worker（独立进程）
 * 启动: node worker/video-worker.mjs
 */
import { Queue, Worker } from "bullmq";
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const prisma = new PrismaClient();
const BASE = process.env.SEEDANCE_API_BASE || "https://ark.cn-beijing.volces.com/api/v3";
const API_KEY = process.env.SEEDANCE_API_KEY || "";
const VIDEO_DIR = path.join(__dirname, "..", "public", "videos");

// 确保视频目录存在
if (!fs.existsSync(VIDEO_DIR)) fs.mkdirSync(VIDEO_DIR, { recursive: true });

async function seedanceRequest(endpoint, body) {
  const res = await fetch(`${BASE}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${API_KEY}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `API ${res.status}`);
  }
  return res.json();
}

async function seedanceGet(endpoint) {
  const res = await fetch(`${BASE}${endpoint}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${API_KEY}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `API ${res.status}`);
  }
  return res.json();
}

const MODEL_MAP = {
  "seedance-2.0": "doubao-seedance-2-0-260128",
  "seedance-2.0-fast": "doubao-seedance-2-0-fast-260128",
  "seedance-2.0-mini": "doubao-seedance-2-0-mini-260128",
  "seedance-1.5-pro": "doubao-seedance-1-5-pro-251215",
  "seedance-1.0-pro": "doubao-seedance-1-0-pro-250528",
  "seedance-1.0-pro-fast": "doubao-seedance-1-0-pro-fast-251015",
  "seedance-1.0-lite-t2v": "doubao-seedance-1-0-lite-t2v-250428",
  "seedance-1.0-lite-i2v": "doubao-seedance-1-0-lite-i2v-250428",
};

const worker = new Worker("video-generation", async (job) => {
  const { generationId } = job.data;
  const gen = await prisma.aIGeneration.findUnique({ where: { id: generationId } });
  if (!gen) throw new Error(`任务不存在: ${generationId}`);

  await prisma.aIGeneration.update({ where: { id: generationId }, data: { status: "processing", progress: 5 } });
  await job.updateProgress(5);

  const cfg = gen.inputConfig;
  const modelId = MODEL_MAP[cfg.model] || "doubao-seedance-1-0-pro-fast-251015";
  // 不同模型 duration 上限不同
  const duration = Math.min(cfg.duration || 5, cfg.model?.startsWith("seedance-2") ? 30 : cfg.model?.startsWith("seedance-1.5") ? 15 : 12);
  const content = [];
  if (cfg.imageUrl) content.push({ type: "image_url", image_url: { url: cfg.imageUrl } });
  if (cfg.prompt) content.push({ type: "text", text: cfg.prompt });

  try {
    // Seedance 2.0 传4K，1.x 传1080P
    const isSeedance2 = cfg.model?.startsWith("seedance-2");
    const resolution = cfg.resolution || (isSeedance2 ? "4K" : "1080P");

    // 打印 prompt（方便对比）
    console.log(`[Worker] 模型: ${modelId} | 时长: ${duration}s | 分辨率: ${resolution}`);
    console.log(`[Worker] Prompt: ${(cfg.prompt || "(仅图片)").slice(0, 500)}`);

    // 干跑模式：只输出 prompt，不调 API
    if (process.env.DRY_RUN === "true") {
      console.log(`[Worker] DRY_RUN 跳过 API`);
      await prisma.aIGeneration.update({
        where: { id: generationId }, data: { status: "completed", outputVideoUrl: "", progress: 100, completedAt: new Date(), errorMessage: "DRY_RUN" },
      });
      return;
    }
    const task = await seedanceRequest("/contents/generations/tasks", {
      model: modelId, content, ratio: cfg.aspectRatio || "16:9", duration,
      resolution,
      ...(cfg.prompt ? { negative_prompt: "low quality, blurry, distorted, watermark, text, logo, ugly, bad anatomy, deformed" } : {}),
    });
    await job.updateProgress(15);
    console.log(`[Worker] 任务已提交: ${task.id}`);

    // 轮询
    let result;
    for (let i = 0; i < 180; i++) {
      await new Promise(r => setTimeout(r, 2000));
      result = await seedanceGet(`/contents/generations/tasks/${task.id}`);
      const progress = 15 + Math.min(80, Math.round((i / 180) * 80));
      await job.updateProgress(progress);
      await prisma.aIGeneration.update({ where: { id: generationId }, data: { progress } });
      if (result.status === "succeeded" || result.status === "failed") break;
    }

    if (result?.status === "succeeded") {
      const videoUrl = result.content?.video_url || result.output?.video_url;
      if (!videoUrl) throw new Error("未获取到视频地址");

      // 下载视频到本地（无 OSS 方案）
      const filename = `${generationId}.mp4`;
      const localPath = path.join(VIDEO_DIR, filename);
      const videoRes = await fetch(videoUrl);
      const buffer = Buffer.from(await videoRes.arrayBuffer());
      fs.writeFileSync(localPath, buffer);

      const serveUrl = `/videos/${filename}`;
      await prisma.aIGeneration.update({
        where: { id: generationId },
        data: { status: "completed", outputVideoUrl: serveUrl, progress: 100, completedAt: new Date() },
      });

      await prisma.userAsset.create({
        data: { userId: gen.userId, generationId: gen.id, type: "video", url: serveUrl },
      });

      console.log(`[Worker] 完成: ${serveUrl} (${(buffer.length / 1024 / 1024).toFixed(1)}MB)`);
    } else {
      throw new Error(result?.error?.message || "生成失败");
    }
  } catch (e) {
    console.error(`[Worker] 失败:`, e.message);
    await prisma.aIGeneration.update({
      where: { id: generationId },
      data: { status: "failed", errorMessage: e.message, progress: 0 },
    });
    throw e;
  }
}, { connection: { url: process.env.REDIS_URL || "redis://localhost:6379" }, concurrency: 2 });

console.log("🎬 视频生成 Worker 已启动 (PID: " + process.pid + ")");
process.on("SIGTERM", async () => { await worker.close(); process.exit(0); });
