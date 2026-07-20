/**
 * 视频生成 Worker（独立进程）
 * 启动: node worker/video-worker.mjs
 *
 * 与 src/lib/ai/seedance-config.ts / gateway 口径对齐：
 * - 共用 shared/seedance-config.mjs 的 MODEL_MAP 与 resolveGenerationParams
 * - watermark: false
 * - 支持 videoMode
 * - 可选轻后期 ENABLE_LIGHT_POST
 */
import { Worker } from "bullmq";
import { PrismaClient } from "@prisma/client";
import { execFile } from "child_process";
import fs from "fs";
import path from "path";
import { promisify } from "util";
import { fileURLToPath } from "url";
import { resolveGenerationParams, SEEDANCE_API_BASE, buildSeedanceImageContent, normalizeImageUrls } from "../shared/seedance-config.mjs";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// 轻量 .env 加载（Worker 为独立 node 进程，不经过 Next.js）
try {
  const envPath = path.join(__dirname, "..", ".env");
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      const key = m[1];
      let val = m[2].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) process.env[key] = val;
    }
  }
} catch {}

const prisma = new PrismaClient();
const BASE = process.env.SEEDANCE_API_BASE || SEEDANCE_API_BASE;
const API_KEY = process.env.SEEDANCE_API_KEY || "";
const VIDEO_DIR = path.join(__dirname, "..", "public", "videos");
const BGM_DIR = path.join(__dirname, "..", "assets", "bgm");

/** 默认 BGM：优先商用 default.mp3，其次占位 default.wav（scripts/gen-placeholder-bgm.mjs 生成） */
function defaultBgmPath() {
  const mp3 = path.join(BGM_DIR, "default.mp3");
  if (fs.existsSync(mp3)) return mp3;
  return path.join(BGM_DIR, "default.wav");
}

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

async function ffmpegAvailable() {
  try {
    await execFileAsync("ffmpeg", ["-version"]);
    return true;
  } catch {
    return false;
  }
}

/**
 * 轻后期：CTA 字幕 + 可选 BGM（ENABLE_LIGHT_POST=true）
 */
async function applyLightPost(inputPath, outputPath, ctaText) {
  if (process.env.ENABLE_LIGHT_POST !== "true") return inputPath;
  if (!(await ffmpegAvailable())) {
    console.warn("[Worker] ffmpeg 不可用，跳过轻后期");
    return inputPath;
  }

  const safeCta = (ctaText || process.env.LIGHT_POST_CTA || "Shop Now")
    .replace(/[:\\']/g, "")
    .slice(0, 40);
  const bgmPath = process.env.LIGHT_POST_BGM
    ? path.resolve(process.cwd(), process.env.LIGHT_POST_BGM)
    : defaultBgmPath();
  const hasBgm = fs.existsSync(bgmPath);

  const drawtext = `drawtext=text='${safeCta}':fontsize=36:fontcolor=white:borderw=2:bordercolor=black:x=(w-text_w)/2:y=h-th-48:enable='gte(t,0.5)'`;

  try {
    if (hasBgm) {
      await execFileAsync("ffmpeg", [
        "-y",
        "-i", inputPath,
        "-i", bgmPath,
        "-filter_complex",
        `[0:v]${drawtext}[v];[1:a]volume=0.25[a]`,
        "-map", "[v]",
        "-map", "[a]",
        "-shortest",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "23",
        "-c:a", "aac",
        "-movflags", "+faststart",
        outputPath,
      ]);
    } else {
      await execFileAsync("ffmpeg", [
        "-y",
        "-i", inputPath,
        "-vf", drawtext,
        "-c:a", "copy",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "23",
        "-movflags", "+faststart",
        outputPath,
      ]);
    }
    console.log(`[Worker] 轻后期完成${hasBgm ? " (含 BGM)" : " (仅字幕)"}`);
    return outputPath;
  } catch (e) {
    console.warn("[Worker] 轻后期失败，保留原片:", e.message);
    return inputPath;
  }
}

/**
 * 最终失败退积分（幂等：同一 generationId 只退一次）
 */
async function refundCredits(gen) {
  if (!gen.creditsCost || gen.creditsCost <= 0) return;
  const existing = await prisma.creditTransaction.findFirst({
    where: { userId: gen.userId, type: "refund", referenceId: gen.id },
  });
  if (existing) return;
  await prisma.$transaction([
    prisma.userCredits.update({
      where: { userId: gen.userId },
      data: { balance: { increment: gen.creditsCost }, totalSpent: { decrement: gen.creditsCost } },
    }),
    prisma.creditTransaction.create({
      data: {
        userId: gen.userId,
        type: "refund",
        amount: gen.creditsCost,
        source: "生成失败退款",
        referenceId: gen.id,
      },
    }),
  ]);
  console.log(`[Worker] 已退还 ${gen.creditsCost} 积分 → user ${gen.userId}`);
}

const worker = new Worker(
  "video-generation",
  async (job) => {
    const { generationId } = job.data;
    const gen = await prisma.aIGeneration.findUnique({ where: { id: generationId } });
    if (!gen) throw new Error(`任务不存在: ${generationId}`);

    await prisma.aIGeneration.update({
      where: { id: generationId },
      data: { status: "processing", progress: 5 },
    });
    await job.updateProgress(5);

    const cfg = gen.inputConfig || {};
    const resolved = resolveGenerationParams(cfg);
    const imageUrls = normalizeImageUrls(cfg);
    for (const url of imageUrls) {
      if (String(url).startsWith("data:")) {
        throw new Error("不支持 data URL，请上传公网可访问图片");
      }
    }
    const content = [
      ...buildSeedanceImageContent(imageUrls),
    ];
    if (cfg.prompt) content.push({ type: "text", text: cfg.prompt });

    try {
      console.log(
        `[Worker] 模型: ${resolved.endpointId} | mode: ${resolved.videoMode} | ${resolved.duration}s | ${resolved.resolution} | ${resolved.aspectRatio} | images: ${imageUrls.length}`
      );
      console.log(`[Worker] Prompt: ${(cfg.prompt || "(仅图片)").slice(0, 500)}`);

      if (process.env.DRY_RUN === "true") {
        console.log(`[Worker] DRY_RUN 跳过 API`);
        await prisma.aIGeneration.update({
          where: { id: generationId },
          data: {
            status: "completed",
            outputVideoUrl: "",
            progress: 100,
            completedAt: new Date(),
            errorMessage: "DRY_RUN",
          },
        });
        return;
      }

      const task = await seedanceRequest("/contents/generations/tasks", {
        model: resolved.endpointId,
        content,
        ratio: resolved.aspectRatio,
        duration: resolved.duration,
        resolution: resolved.resolution,
        watermark: resolved.watermark,
      });
      await job.updateProgress(15);
      console.log(`[Worker] 任务已提交: ${task.id}`);

      let result;
      for (let i = 0; i < 180; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        result = await seedanceGet(`/contents/generations/tasks/${task.id}`);
        const progress = 15 + Math.min(80, Math.round((i / 180) * 80));
        await job.updateProgress(progress);
        await prisma.aIGeneration.update({ where: { id: generationId }, data: { progress } });
        if (result.status === "succeeded" || result.status === "failed") break;
      }

      if (result?.status === "succeeded") {
        const videoUrl = result.content?.video_url || result.output?.video_url;
        if (!videoUrl) throw new Error("未获取到视频地址");

        const filename = `${generationId}.mp4`;
        const localPath = path.join(VIDEO_DIR, filename);
        const rawPath = path.join(VIDEO_DIR, `${generationId}.raw.mp4`);
        const videoRes = await fetch(videoUrl);
        const buffer = Buffer.from(await videoRes.arrayBuffer());
        fs.writeFileSync(rawPath, buffer);

        const finalPath = await applyLightPost(rawPath, localPath, cfg.ctaText);
        if (finalPath !== localPath && fs.existsSync(finalPath)) {
          fs.copyFileSync(finalPath, localPath);
        } else if (finalPath === rawPath) {
          fs.copyFileSync(rawPath, localPath);
        }
        try {
          if (fs.existsSync(rawPath) && rawPath !== localPath) fs.unlinkSync(rawPath);
        } catch {}

        const serveUrl = `/videos/${filename}`;
        await prisma.aIGeneration.update({
          where: { id: generationId },
          data: {
            status: "completed",
            outputVideoUrl: serveUrl,
            progress: 100,
            completedAt: new Date(),
          },
        });

        await prisma.userAsset.create({
          data: { userId: gen.userId, generationId: gen.id, type: "video", url: serveUrl },
        });

        const size = fs.statSync(localPath).size;
        console.log(`[Worker] 完成: ${serveUrl} (${(size / 1024 / 1024).toFixed(1)}MB)`);
      } else {
        throw new Error(result?.error?.message || "生成失败");
      }
    } catch (e) {
      // BullMQ v5：attemptsMade 含当前次；仅重试耗尽才终结并退积分
      const maxAttempts = job.opts?.attempts || 1;
      const isFinalAttempt = (job.attemptsMade || 1) >= maxAttempts;
      console.error(`[Worker] 失败 (第 ${job.attemptsMade}/${maxAttempts} 次):`, e.message);

      if (isFinalAttempt) {
        await prisma.aIGeneration.update({
          where: { id: generationId },
          data: { status: "failed", errorMessage: e.message, progress: 0 },
        });
        try {
          await refundCredits(gen);
        } catch (refundErr) {
          console.error(`[Worker] 退积分失败（需人工处理）: ${generationId}`, refundErr.message);
        }
      } else {
        await prisma.aIGeneration.update({
          where: { id: generationId },
          data: { status: "pending", errorMessage: `${e.message}（自动重试中）`, progress: 0 },
        });
      }
      throw e;
    }
  },
  { connection: { url: process.env.REDIS_URL || "redis://localhost:6379" }, concurrency: 2 }
);

console.log("🎬 视频生成 Worker 已启动 (PID: " + process.pid + ")");
process.on("SIGTERM", async () => {
  await worker.close();
  process.exit(0);
});
