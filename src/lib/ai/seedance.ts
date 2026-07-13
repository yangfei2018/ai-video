import { AIGenerateInput, AIGenerateResult, AIModelAdapter } from "@/types";

// 火山方舟 API
const API_BASE = "https://ark.cn-beijing.volces.com/api/v3";
const API_KEY = () => process.env.SEEDANCE_API_KEY!;

// 模型 ID 映射
const MODEL_MAP: Record<string, string> = {
  "seedance-2.0": "doubao-seedance-2-0-260128",
  "seedance-2.0-fast": "doubao-seedance-2.0-fast",
  "seedance-2.0-mini": "doubao-seedance-2.0-mini",
  "seedance-1.5-pro": "doubao-seedance-1-5-pro-251215",
  "seedance-1.0-pro": "doubao-seedance-1-0-pro-250528",
  "seedance-1.0-pro-fast": "doubao-seedance-1-0-pro-fast-251015",
  "seedance-1.0-lite-t2v": "doubao-seedance-1-0-lite-t2v-250428",
  "seedance-1.0-lite-i2v": "doubao-seedance-1-0-lite-i2v-250428",
};

async function apiRequest(path: string, body: any) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY()}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).error?.message || (err as any).message || `Seedance API 错误: ${res.status}`);
  }
  return res.json();
}

/** 提交视频生成任务 */
async function submitTask(params: {
  modelId: string;
  prompt?: string;
  imageUrl?: string;
  duration?: number;
  ratio?: string;
}): Promise<string> {
  const content: any[] = [];
  if (params.imageUrl) {
    content.push({ type: "image_url", image_url: { url: params.imageUrl } });
  }
  if (params.prompt) {
    content.push({ type: "text", text: params.prompt });
  }

  const res = await apiRequest("/contents/generations/tasks", {
    model: params.modelId,
    content,
    ratio: params.ratio || "16:9",
    duration: params.duration || 5,
    watermark: false,
  });

  return res.id || res.task_id;
}

/** 查询任务状态 */
async function queryTask(taskId: string, modelId?: string): Promise<{
  status: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  error?: string;
}> {
  const res = await apiRequest(`/contents/generations/tasks/${taskId}`, { model: modelId });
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
    const modelId = MODEL_MAP[input.model] || "doubao-seedance-1-0-pro-250528";
    const taskId = await submitTask({
      modelId,
      prompt: input.prompt,
      imageUrl: input.imageUrl,
      duration: input.duration,
      ratio: input.aspectRatio,
    });
    return { externalTaskId: taskId };
  },

  async queryStatus(externalTaskId: string): Promise<AIGenerateResult> {
    const res = await queryTask(externalTaskId);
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
