import { AIGenerateInput, AIGenerateResult, AIModelAdapter } from "@/types";

const API_BASE = "https://api.kling.kuaishou.com/v1";
const API_KEY = () => process.env.KLING_API_KEY!;

async function apiRequest(path: string, body: any) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${API_KEY()}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).message || `可灵 API 错误: ${res.status}`);
  }
  return res.json();
}

export const klingAdapter: AIModelAdapter = {
  name: "可灵",
  provider: "快手",
  types: ["text2video", "image2video"],

  async generate(input: AIGenerateInput) {
    const isImage2Video = !!input.imageUrl;
    const endpoint = isImage2Video ? "/videos/image2video" : "/videos/text2video";

    const body: any = {
      model: "kling-v1",
      duration: input.duration || 5,
      aspect_ratio: input.aspectRatio || "16:9",
    };

    if (isImage2Video) {
      body.image_url = input.imageUrl;
      body.prompt = input.prompt || "";
    } else {
      body.prompt = input.prompt || "";
    }

    const res = await apiRequest(endpoint, body);
    return { externalTaskId: res.data?.task_id || res.task_id };
  },

  async queryStatus(externalTaskId: string): Promise<AIGenerateResult> {
    const res = await apiRequest(`/videos/${externalTaskId}`, {});
    const data = res.data || res;
    return {
      taskId: externalTaskId,
      status: mapStatus(data.status),
      videoUrl: data.video_url || data.result_url,
      thumbnailUrl: data.thumbnail_url,
      error: data.error?.message,
    };
  },
};

function mapStatus(s: string): AIGenerateResult["status"] {
  switch (s) {
    case "succeed":
    case "completed":
      return "completed";
    case "failed":
      return "failed";
    case "processing":
      return "processing";
    default:
      return "pending";
  }
}
