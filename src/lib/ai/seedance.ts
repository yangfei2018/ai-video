import { AIGenerateInput, AIGenerateResult, AIModelAdapter } from "@/types";

const API_BASE = "https://api.volcengine.com/v1/seedance";
const API_KEY = () => process.env.SEEDANCE_API_KEY!;

async function apiRequest(path: string, body: any) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${API_KEY()}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).message || `Seedance API 错误: ${res.status}`);
  }
  return res.json();
}

export const seedanceAdapter: AIModelAdapter = {
  name: "Seedance 2.0",
  provider: "字节跳动",
  types: ["text2video", "image2video"],

  async generate(input: AIGenerateInput) {
    const res = await apiRequest("/generations", {
      model: "seedance-2.0",
      prompt: input.prompt || "",
      image_url: input.imageUrl,
      duration: input.duration || 5,
      aspect_ratio: input.aspectRatio || "16:9",
    });
    return { externalTaskId: res.id || res.task_id };
  },

  async queryStatus(externalTaskId: string): Promise<AIGenerateResult> {
    const res = await apiRequest(`/generations/${externalTaskId}`, {});
    return {
      taskId: externalTaskId,
      status: mapStatus(res.status),
      videoUrl: res.video_url || res.output_url,
      thumbnailUrl: res.thumbnail_url,
      error: res.error?.message,
    };
  },
};

function mapStatus(s: string): AIGenerateResult["status"] {
  switch (s) {
    case "succeeded":
    case "completed":
      return "completed";
    case "failed":
    case "error":
      return "failed";
    case "processing":
    case "running":
      return "processing";
    default:
      return "pending";
  }
}
