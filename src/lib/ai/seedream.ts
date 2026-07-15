import { AIGenerateInput, AIGenerateResult, AIModelAdapter } from "@/types";
import { resolveImageParams, SEEDREAM_API_BASE } from "./seedream-config";

/** 图片专用 Key 优先，便于与视频用量分账；未配置时回退旧变量 */
const API_KEY = () =>
  process.env.SEEDREAM_API_KEY || process.env.ARK_API_KEY || process.env.SEEDANCE_API_KEY || "";

async function apiPost(path: string, body: unknown) {
  const res = await fetch(`${SEEDREAM_API_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY()}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      (err as { error?: { message?: string }; message?: string }).error?.message ||
        (err as { message?: string }).message ||
        `Seedream API 错误: ${res.status}`
    );
  }
  return res.json();
}

export interface SeedreamGenerateResult {
  imageUrls: string[];
  externalTaskId?: string;
}

/** 同步调用方舟 images/generations（多数情况直接返回 URL） */
export async function generateSeedreamImages(
  input: AIGenerateInput & { n?: number; size?: string }
): Promise<SeedreamGenerateResult> {
  if (!API_KEY()) throw new Error("未配置 SEEDREAM_API_KEY（或 ARK_API_KEY / SEEDANCE_API_KEY）");

  const resolved = resolveImageParams({
    model: input.model,
    aspectRatio: input.aspectRatio,
    size: input.size,
    n: input.n,
  });

  const body: Record<string, unknown> = {
    model: resolved.endpointId,
    prompt: input.prompt || "",
    size: resolved.size,
    n: resolved.n,
    response_format: "url",
    watermark: false,
  };

  if (input.type === "image2image" && input.imageUrl) {
    body.image = input.imageUrl;
  }

  const res = await apiPost("/images/generations", body);
  const data = (res.data || []) as Array<{ url?: string; b64_json?: string }>;
  const imageUrls = (Array.isArray(data) ? data : [])
    .map((d) => d.url)
    .filter((u): u is string => Boolean(u));

  if (imageUrls.length === 0) {
    const taskId = res.id || res.task_id;
    if (taskId) return { imageUrls: [], externalTaskId: String(taskId) };
    throw new Error("未获取到图片地址");
  }

  return { imageUrls, externalTaskId: res.created ? String(res.created) : undefined };
}

export const seedreamAdapter: AIModelAdapter = {
  name: "Seedream",
  provider: "字节跳动",
  types: ["text2image", "image2image"],

  async generate(input: AIGenerateInput) {
    const result = await generateSeedreamImages(input);
    if (result.externalTaskId && result.imageUrls.length === 0) {
      return { externalTaskId: result.externalTaskId };
    }
    const packed = `sync:${Buffer.from(JSON.stringify(result.imageUrls)).toString("base64url")}`;
    return { externalTaskId: packed };
  },

  async queryStatus(externalTaskId: string): Promise<AIGenerateResult> {
    if (externalTaskId.startsWith("sync:")) {
      const b64 = externalTaskId.slice(5);
      const urls = JSON.parse(Buffer.from(b64, "base64url").toString("utf8")) as string[];
      return {
        taskId: externalTaskId,
        status: "completed",
        imageUrl: urls[0],
        thumbnailUrl: urls[0],
      };
    }

    try {
      const res = await apiPost(`/images/generations/${externalTaskId}`, {});
      const data = (res.data || []) as Array<{ url?: string }>;
      const url = data[0]?.url;
      if (url) {
        return { taskId: externalTaskId, status: "completed", imageUrl: url, thumbnailUrl: url };
      }
      if (res.status === "failed" || res.error) {
        return {
          taskId: externalTaskId,
          status: "failed",
          error: res.error?.message || "生成失败",
        };
      }
      return { taskId: externalTaskId, status: "processing" };
    } catch {
      return { taskId: externalTaskId, status: "processing" };
    }
  },
};
