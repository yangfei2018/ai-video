import { AIGenerateInput, AIGenerateResult, AIModelAdapter } from "@/types";
import {
  MODEL_MAP,
  SEEDANCE_API_BASE,
  buildSeedanceImageContent,
  normalizeImageUrls,
  resolveGenerationParams,
} from "./seedance-config";

const API_KEY = () => process.env.SEEDANCE_API_KEY!;

async function apiPost(path: string, body: unknown) {
  const res = await fetch(`${SEEDANCE_API_BASE}${path}`, {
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
        `Seedance API 错误: ${res.status}`
    );
  }
  return res.json();
}

async function apiGet(path: string) {
  const res = await fetch(`${SEEDANCE_API_BASE}${path}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${API_KEY()}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      (err as { error?: { message?: string }; message?: string }).error?.message ||
        (err as { message?: string }).message ||
        `Seedance API 错误: ${res.status}`
    );
  }
  return res.json();
}

/** 提交视频生成任务（Gateway / Worker 共用逻辑口径） */
export async function submitSeedanceTask(input: AIGenerateInput & {
  videoMode?: string;
  resolution?: string;
}): Promise<string> {
  const resolved = resolveGenerationParams({
    model: input.model,
    videoMode: input.videoMode,
    duration: input.duration,
    resolution: input.resolution,
    aspectRatio: input.aspectRatio,
  });

  const content: Array<Record<string, unknown>> = [
    ...buildSeedanceImageContent(normalizeImageUrls(input)),
  ];
  if (input.prompt) {
    content.push({ type: "text", text: input.prompt });
  }

  const res = await apiPost("/contents/generations/tasks", {
    model: resolved.endpointId,
    content,
    ratio: resolved.aspectRatio,
    duration: resolved.duration,
    resolution: resolved.resolution,
    watermark: resolved.watermark,
  });

  return res.id || res.task_id;
}

export async function querySeedanceTask(taskId: string): Promise<{
  status: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  error?: string;
}> {
  const res = await apiGet(`/contents/generations/tasks/${taskId}`);
  return {
    status: res.status,
    videoUrl: res.content?.video_url || res.output?.video_url,
    thumbnailUrl: res.content?.thumbnail_url || res.output?.thumbnail_url,
    error: res.error?.message,
  };
}

export const seedanceAdapter: AIModelAdapter = {
  name: "Seedance",
  provider: "字节跳动",
  types: ["text2video", "image2video"],

  async generate(input: AIGenerateInput) {
    const taskId = await submitSeedanceTask(input);
    return { externalTaskId: taskId };
  },

  async queryStatus(externalTaskId: string): Promise<AIGenerateResult> {
    const res = await querySeedanceTask(externalTaskId);
    return {
      taskId: externalTaskId,
      status: mapStatus(res.status),
      videoUrl: res.videoUrl,
      thumbnailUrl: res.thumbnailUrl,
      error: res.error,
    };
  },
};

function mapStatus(s: string): AIGenerateResult["status"] {
  switch (s?.toLowerCase()) {
    case "succeeded":
    case "completed":
    case "done":
      return "completed";
    case "failed":
    case "error":
      return "failed";
    case "running":
    case "processing":
    case "queued":
      return "processing";
    default:
      return "pending";
  }
}

export { MODEL_MAP };
