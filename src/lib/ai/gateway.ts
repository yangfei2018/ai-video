import { AIGenerateInput, AIGenerateResult, AIModelInfo, AIType } from "@/types";
import { seedanceAdapter } from "./seedance";
import { seedreamAdapter } from "./seedream";
import { openaiImageAdapter } from "./openai-image";
import { klingAdapter } from "./kling";
import { jimengAdapter } from "./jimeng";
import { tongyiAdapter } from "./tongyi";
import { seedreamCreditsPerTask } from "./seedream-config";
import { calcVideoCredits, VIDEO_DEFAULTS } from "./video-credits";

const adapters: Record<string, any> = {
  // Seedance 2.0 系列
  "seedance-2.0": seedanceAdapter,
  "seedance-2.0-fast": seedanceAdapter,
  "seedance-2.0-mini": seedanceAdapter,
  // Seedance 1.x 系列
  "seedance-1.5-pro": seedanceAdapter,
  "seedance-1.0-pro": seedanceAdapter,
  "seedance-1.0-pro-fast": seedanceAdapter,
  "seedance-1.0-lite-t2v": seedanceAdapter,
  "seedance-1.0-lite-i2v": seedanceAdapter,
  // Seedream 图片
  "seedream-5.0-pro": seedreamAdapter,
  "seedream-5.0": seedreamAdapter,
  "seedream-4.5": seedreamAdapter,
  "seedream-4.0": seedreamAdapter,
  // GPT Image（OpenAI 兼容聚合）
  "gpt-image-2": openaiImageAdapter,
  // 待接入
  kling: klingAdapter,
  jimeng: jimengAdapter,
  tongyi: tongyiAdapter,
};

export function getAdapter(model: string) {
  const adapter = adapters[model];
  if (!adapter) throw new Error(`不支持的模型: ${model}`);
  return adapter;
}

export async function generateWithModel(input: AIGenerateInput): Promise<{ externalTaskId: string }> {
  const adapter = getAdapter(input.model);
  return adapter.generate(input);
}

export async function queryTaskStatus(model: string, externalTaskId: string): Promise<AIGenerateResult> {
  const adapter = getAdapter(model);
  return adapter.queryStatus(externalTaskId);
}

/** 列表展示用：默认参数下的参考积分；实际扣费见 calcVideoCredits */
export function getAvailableModels(typeFilter?: AIType | AIType[]): AIModelInfo[] {
  const gptCredits = parseInt(process.env.GPT_IMAGE_CREDITS_PER_TASK || "8", 10);
  const ref = {
    duration: VIDEO_DEFAULTS.duration,
    resolution: VIDEO_DEFAULTS.resolution,
  };
  const all: AIModelInfo[] = [
    { id: "seedance-2.0", name: "Seedance 2.0", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: calcVideoCredits({ model: "seedance-2.0", ...ref }), description: "最新旗舰 · 多模态音视频" },
    { id: "seedance-2.0-fast", name: "Seedance 2.0 Fast", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: calcVideoCredits({ model: "seedance-2.0-fast", ...ref }), description: "2.0加速版 · 约旗舰7折" },
    { id: "seedance-2.0-mini", name: "Seedance 2.0 Mini", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: calcVideoCredits({ model: "seedance-2.0-mini", ...ref }), description: "2.0轻量版 · 约旗舰5折" },
    { id: "seedance-1.5-pro", name: "Seedance 1.5 Pro", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: calcVideoCredits({ model: "seedance-1.5-pro" }), description: "支持有声视频" },
    { id: "seedance-1.0-pro", name: "Seedance 1.0 Pro", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: calcVideoCredits({ model: "seedance-1.0-pro" }), description: "经典旗舰 · 画质优秀" },
    { id: "seedance-1.0-pro-fast", name: "Seedance 1.0 Pro Fast", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: calcVideoCredits({ model: "seedance-1.0-pro-fast" }), description: "快速生成" },
    { id: "seedance-1.0-lite-t2v", name: "Seedance 1.0 Lite (文生视频)", provider: "字节跳动", types: ["text2video"], creditsPerTask: calcVideoCredits({ model: "seedance-1.0-lite-t2v" }), description: "轻量文生视频" },
    { id: "seedance-1.0-lite-i2v", name: "Seedance 1.0 Lite (图生视频)", provider: "字节跳动", types: ["image2video"], creditsPerTask: calcVideoCredits({ model: "seedance-1.0-lite-i2v" }), description: "轻量图生视频" },
    {
      id: "seedream-5.0-pro",
      name: "Seedream 5.0 Pro",
      provider: "字节跳动",
      types: ["text2image", "image2image"],
      creditsPerTask: seedreamCreditsPerTask() + 2,
      description: "最新旗舰 · 画质最佳",
    },
    {
      id: "seedream-5.0",
      name: "Seedream 5.0",
      provider: "字节跳动",
      types: ["text2image", "image2image"],
      creditsPerTask: 0,
      description: "免费额度 · 每日限量",
    },
    {
      id: "seedream-4.5",
      name: "Seedream 4.5",
      provider: "字节跳动",
      types: ["text2image", "image2image"],
      creditsPerTask: seedreamCreditsPerTask() + 1,
      description: "更高画质 · 2K/4K",
    },
    {
      id: "seedream-4.0",
      name: "Seedream 4.0",
      provider: "字节跳动",
      types: ["text2image", "image2image"],
      creditsPerTask: seedreamCreditsPerTask(),
      description: "方舟文生图/图生图 · 电商主图推荐",
    },
    {
      id: "gpt-image-2",
      name: "GPT Image 2",
      provider: "OpenAI 兼容",
      types: ["text2image", "image2image"],
      creditsPerTask: Number.isFinite(gptCredits) && gptCredits > 0 ? gptCredits : 8,
      description: "高端档 · 需配置 OPENAI_API_KEY + OPENAI_BASE_URL",
    },
  ];

  if (!typeFilter) return all;
  const types = Array.isArray(typeFilter) ? typeFilter : [typeFilter];
  return all.filter((m) => m.types.some((t) => types.includes(t)));
}
