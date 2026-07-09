import { AIGenerateInput, AIGenerateResult, AIModelAdapter } from "@/types";

const API_BASE = "https://api.volcengine.com/v1/jimeng";
const API_KEY = () => process.env.JIMENG_API_KEY!;

async function apiRequest(path: string, body: any) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${API_KEY()}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).message || `即梦 API 错误: ${res.status}`);
  }
  return res.json();
}

export const jimengAdapter: AIModelAdapter = {
  name: "即梦",
  provider: "字节跳动",
  types: ["text2image", "image2image", "text2video"],

  async generate(input: AIGenerateInput) {
    let endpoint: string;
    const body: any = { prompt: input.prompt || "" };

    switch (input.type) {
      case "text2image":
        endpoint = "/images/generate";
        break;
      case "image2image":
        endpoint = "/images/image2image";
        body.image_url = input.imageUrl;
        break;
      case "text2video":
        endpoint = "/videos/generate";
        body.duration = input.duration || 5;
        body.aspect_ratio = input.aspectRatio || "16:9";
        break;
      default:
        throw new Error(`即梦不支持的类型: ${input.type}`);
    }

    const res = await apiRequest(endpoint, body);
    return { externalTaskId: res.id || res.task_id };
  },

  async queryStatus(externalTaskId: string): Promise<AIGenerateResult> {
    const res = await apiRequest(`/tasks/${externalTaskId}`, {});
    return {
      taskId: externalTaskId,
      status: mapStatus(res.status),
      videoUrl: res.video_url || res.image_url || res.result_url,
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
