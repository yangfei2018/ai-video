/**
 * 图片生成 Worker（独立进程）
 * 启动: node worker/image-worker.mjs
 *
 * 支持 Seedream（方舟）与 GPT Image（OpenAI 兼容）
 */
import { Worker } from "bullmq";
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { resolveImageParams, SEEDREAM_API_BASE } from "../shared/seedream-config.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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
const IMAGE_DIR = path.join(__dirname, "..", "public", "images");
if (!fs.existsSync(IMAGE_DIR)) fs.mkdirSync(IMAGE_DIR, { recursive: true });

function arkKey() {
  // 图片专用 Key 优先，便于与视频 SEEDANCE_API_KEY 分账统计
  return process.env.SEEDREAM_API_KEY || process.env.ARK_API_KEY || process.env.SEEDANCE_API_KEY || "";
}

async function generateSeedream(cfg) {
  const resolved = resolveImageParams(cfg);
  const body = {
    model: resolved.endpointId,
    prompt: cfg.prompt || "",
    size: resolved.size,
    n: resolved.n,
    response_format: "url",
    watermark: false,
  };
  if (cfg.imageUrl) body.image = cfg.imageUrl;

  const base = process.env.ARK_API_BASE || process.env.SEEDANCE_API_BASE || SEEDREAM_API_BASE;
  const res = await fetch(`${base}/images/generations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${arkKey()}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || err.message || `Seedream API ${res.status}`);
  }
  const json = await res.json();
  const data = json.data || [];
  const urls = data.map((d) => d.url).filter(Boolean);
  if (!urls.length) throw new Error("未获取到图片地址");
  return urls;
}

async function generateGptImage(cfg) {
  const key = process.env.OPENAI_API_KEY || "";
  if (!key) throw new Error("未配置 OPENAI_API_KEY");
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.GPT_IMAGE_MODEL || "gpt-image-2";
  const n = Math.min(Math.max(Number(cfg.n) || 1, 1), 4);
  let size = cfg.size;
  if (!size || !/^\d+x\d+$/i.test(size)) {
    if (cfg.aspectRatio === "16:9") size = "1792x1024";
    else if (cfg.aspectRatio === "9:16") size = "1024x1792";
    else size = "1024x1024";
  }

  const body = {
    model,
    prompt: cfg.prompt || "",
    n,
    size,
    response_format: "url",
  };
  if (cfg.imageUrl) body.image = cfg.imageUrl;

  const res = await fetch(`${base}/images/generations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || err.message || `GPT Image API ${res.status}`);
  }
  const json = await res.json();
  const data = json.data || [];
  const urls = data
    .map((d) => {
      if (d.url) return d.url;
      if (d.b64_json) return `data:image/png;base64,${d.b64_json}`;
      return null;
    })
    .filter(Boolean);
  if (!urls.length) throw new Error("未获取到图片地址");
  return urls;
}

async function persistImages(generationId, remoteUrls) {
  const localUrls = [];
  for (let i = 0; i < remoteUrls.length; i++) {
    const remote = remoteUrls[i];
    const suffix = remoteUrls.length === 1 ? "" : `-${i}`;
    const filename = `${generationId}${suffix}.jpg`;
    const localPath = path.join(IMAGE_DIR, filename);
    const serveUrl = `/api/images/${filename}`;

    if (remote.startsWith("data:")) {
      const b64 = remote.split(",")[1];
      fs.writeFileSync(localPath, Buffer.from(b64, "base64"));
      localUrls.push(serveUrl);
      continue;
    }

    try {
      const r = await fetch(remote);
      if (!r.ok) throw new Error(`download ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      fs.writeFileSync(localPath, buf);
      localUrls.push(serveUrl);
    } catch (e) {
      console.warn(`[ImageWorker] 本地持久化失败，使用远端 URL: ${e.message}`);
      localUrls.push(remote);
    }
  }
  return localUrls;
}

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
  console.log(`[ImageWorker] 已退还 ${gen.creditsCost} 积分 → user ${gen.userId}`);
}

const worker = new Worker(
  "image-generation",
  async (job) => {
    const { generationId } = job.data;
    const gen = await prisma.aIGeneration.findUnique({ where: { id: generationId } });
    if (!gen) throw new Error(`任务不存在: ${generationId}`);

    await prisma.aIGeneration.update({
      where: { id: generationId },
      data: { status: "processing", progress: 10 },
    });
    await job.updateProgress(10);

    const cfg = gen.inputConfig || {};
    const model = cfg.model || gen.modelId || "seedream-5.0-pro";

    try {
      if (process.env.DRY_RUN === "true") {
        await prisma.aIGeneration.update({
          where: { id: generationId },
          data: {
            status: "completed",
            outputImageUrl: "",
            progress: 100,
            completedAt: new Date(),
            errorMessage: "DRY_RUN",
          },
        });
        return;
      }

      console.log(`[ImageWorker] 模型: ${model} | ${cfg.aspectRatio || "9:16"} | n=${cfg.n || 1}`);
      console.log(`[ImageWorker] Prompt: ${(cfg.prompt || "").slice(0, 300)}`);

      let remoteUrls;
      if (String(model).startsWith("gpt-image") || String(model).startsWith("dall-e")) {
        remoteUrls = await generateGptImage(cfg);
      } else {
        remoteUrls = await generateSeedream(cfg);
      }

      await job.updateProgress(70);
      const localUrls = await persistImages(generationId, remoteUrls);
      const primary = localUrls[0];

      await prisma.aIGeneration.update({
        where: { id: generationId },
        data: {
          status: "completed",
          outputImageUrl: primary,
          thumbnailUrl: primary,
          progress: 100,
          completedAt: new Date(),
          inputConfig: {
            ...cfg,
            imageUrls: localUrls,
          },
        },
      });

      for (const url of localUrls) {
        await prisma.userAsset.create({
          data: { userId: gen.userId, generationId: gen.id, type: "image", url },
        });
      }

      console.log(`[ImageWorker] 完成: ${primary} (共 ${localUrls.length} 张)`);
    } catch (e) {
      const maxAttempts = job.opts?.attempts || 1;
      const isFinalAttempt = (job.attemptsMade || 1) >= maxAttempts;
      console.error(`[ImageWorker] 失败 (第 ${job.attemptsMade}/${maxAttempts} 次):`, e.message);

      if (isFinalAttempt) {
        await prisma.aIGeneration.update({
          where: { id: generationId },
          data: { status: "failed", errorMessage: e.message, progress: 0 },
        });
        try {
          await refundCredits(gen);
        } catch (refundErr) {
          console.error(`[ImageWorker] 退积分失败: ${generationId}`, refundErr.message);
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

console.log("🖼️ 图片生成 Worker 已启动 (PID: " + process.pid + ")");
process.on("SIGTERM", async () => {
  await worker.close();
  process.exit(0);
});
