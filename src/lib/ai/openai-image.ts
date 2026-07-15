/**
 * OpenAI 兼容图片生成（GPT Image 2 等）
 * 通过 OPENAI_BASE_URL + OPENAI_API_KEY 接入聚合平台或 Azure。
 */
import { AIGenerateInput, AIGenerateResult, AIModelAdapter } from "@/types";

const DEFAULT_MODEL = process.env.GPT_IMAGE_MODEL || "gpt-image-2";

function apiBase(): string {
  const base = (process.env.OPENAI_BASE_URL || "").replace(/\/$/, "");
  return base || "https://api.openai.com/v1";
}

function apiKey(): string {
  return process.env.OPENAI_API_KEY || "";
}

export function isOpenAIImageConfigured(): boolean {
  return Boolean(apiKey() && process.env.OPENAI_BASE_URL);
}

/** UI 比例 → OpenAI size */
function mapSize(aspectRatio?: string, sizeTier?: string): string {
  const tier = (sizeTier || "1K").toUpperCase();
  // gpt-image / dall-e 常见尺寸
  if (aspectRatio === "16:9") return tier === "2K" ? "1792x1024" : "1792x1024";
  if (aspectRatio === "9:16") return tier === "2K" ? "1024x1792" : "1024x1792";
  return "1024x1024";
}

export async function generateOpenAIImages(
  input: AIGenerateInput & { n?: number; size?: string }
): Promise<{ imageUrls: string[] }> {
  if (!apiKey()) throw new Error("未配置 OPENAI_API_KEY");

  const n = Math.min(Math.max(Number(input.n) || 1, 1), 4);
  const size =
    input.size && /^\d+x\d+$/i.test(input.size)
      ? input.size
      : mapSize(input.aspectRatio, input.size);

  const body: Record<string, unknown> = {
    model: input.model === "gpt-image-2" ? DEFAULT_MODEL : input.model || DEFAULT_MODEL,
    prompt: input.prompt || "",
    n,
    size,
    response_format: "url",
  };

  // 图生图：部分聚合支持 image 字段
  if (input.type === "image2image" && input.imageUrl) {
    body.image = input.imageUrl;
  }

  const res = await fetch(`${apiBase()}/images/generations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey()}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      (err as { error?: { message?: string }; message?: string }).error?.message ||
        (err as { message?: string }).message ||
        `OpenAI Image API 错误: ${res.status}`
    );
  }

  const json = await res.json();
  const data = (json.data || []) as Array<{ url?: string; b64_json?: string }>;
  const imageUrls = data
    .map((d) => {
      if (d.url) return d.url;
      if (d.b64_json) return `data:image/png;base64,${d.b64_json}`;
      return null;
    })
    .filter((u): u is string => Boolean(u));

  if (imageUrls.length === 0) throw new Error("未获取到图片地址");
  return { imageUrls };
}

export const openaiImageAdapter: AIModelAdapter = {
  name: "GPT Image",
  provider: "OpenAI 兼容",
  types: ["text2image", "image2image"],

  async generate(input: AIGenerateInput) {
    if (!apiKey()) throw new Error("未配置 OPENAI_API_KEY");
    const result = await generateOpenAIImages(input);
    const packed = `sync:${Buffer.from(JSON.stringify(result.imageUrls)).toString("base64url")}`;
    return { externalTaskId: packed };
  },

  async queryStatus(externalTaskId: string): Promise<AIGenerateResult> {
    if (externalTaskId.startsWith("sync:")) {
      const urls = JSON.parse(
        Buffer.from(externalTaskId.slice(5), "base64url").toString("utf8")
      ) as string[];
      return {
        taskId: externalTaskId,
        status: "completed",
        imageUrl: urls[0],
        thumbnailUrl: urls[0],
      };
    }
    return { taskId: externalTaskId, status: "failed", error: "不支持异步查询" };
  },
};
