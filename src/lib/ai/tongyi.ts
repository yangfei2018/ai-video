import { AIGenerateInput, AIGenerateResult, AIModelAdapter } from "@/types";

const API_BASE = "https://dashscope.aliyuncs.com/api/v1";
const API_KEY = () => process.env.TONGYI_API_KEY!;

async function apiRequest(path: string, body: any) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${API_KEY()}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).message || `通义 API 错误: ${res.status}`);
  }
  return res.json();
}

export const tongyiAdapter: AIModelAdapter = {
  name: "通义万相",
  provider: "阿里云",
  types: ["text2image", "image2video"],

  async generate(input: AIGenerateInput) {
    let endpoint: string;
    const body: any = {
      model: input.type === "text2image" ? "wanx-v1" : "wanx-video-v1",
      input: { prompt: input.prompt || "" },
    };

    switch (input.type) {
      case "text2image":
        endpoint = "/services/aigc/text2image/image-synthesis";
        body.parameters = { n: 1, size: "1024*1024" };
        break;
      case "image2video":
        endpoint = "/services/aigc/image2video/video-synthesis";
        body.input.image_url = input.imageUrl;
        body.parameters = { duration: input.duration || 5 };
        break;
      default:
        throw new Error(`通义万相不支持的类型: ${input.type}`);
    }

    const res = await apiRequest(endpoint, body);
    return { externalTaskId: res.output?.task_id || res.task_id };
  },

  async queryStatus(externalTaskId: string): Promise<AIGenerateResult> {
    const res = await apiRequest(`/tasks/${externalTaskId}`, {});
    const output = res.output || res;
    return {
      taskId: externalTaskId,
      status: mapStatus(output.task_status || output.status),
      videoUrl: output.video_url || output.results?.[0]?.url,
      thumbnailUrl: output.thumbnail_url,
      error: output.message,
    };
  },
};

function mapStatus(s: string): AIGenerateResult["status"] {
  switch (s) {
    case "SUCCEEDED":
    case "succeeded":
    case "completed":
      return "completed";
    case "FAILED":
    case "failed":
    case "error":
      return "failed";
    case "RUNNING":
    case "processing":
    case "PENDING":
      return "processing";
    default:
      return "pending";
  }
}
