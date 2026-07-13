import { AIGenerateInput, AIGenerateResult, AIModelInfo } from "@/types";
import { seedanceAdapter } from "./seedance";
import { klingAdapter } from "./kling";
import { jimengAdapter } from "./jimeng";
import { tongyiAdapter } from "./tongyi";

const adapters: Record<string, any> = {
  // Seedance 系列（火山方舟已开通）
  "seedance-2.0": seedanceAdapter,
  "seedance-2.0-fast": seedanceAdapter,
  "seedance-2.0-mini": seedanceAdapter,
  "seedance-1.5-pro": seedanceAdapter,
  "seedance-1.0-pro": seedanceAdapter,
  "seedance-1.0-pro-fast": seedanceAdapter,
  "seedance-1.0-lite-t2v": seedanceAdapter,
  "seedance-1.0-lite-i2v": seedanceAdapter,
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

export function getAvailableModels(): AIModelInfo[] {
  return [
    { id: "seedance-2.0", name: "Seedance 2.0", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: 15, description: "最新旗舰，多模态音视频" },
    { id: "seedance-2.0-fast", name: "Seedance 2.0 Fast", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: 12, description: "2.0 加速版，快至30秒" },
    { id: "seedance-2.0-mini", name: "Seedance 2.0 Mini", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: 8, description: "2.0 轻量版，极致性价比" },
    { id: "seedance-1.5-pro", name: "Seedance 1.5 Pro", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: 10, description: "稳定版，支持有声视频" },
    { id: "seedance-1.0-pro", name: "Seedance 1.0 Pro", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: 6, description: "经典旗舰，画质优秀" },
    { id: "seedance-1.0-pro-fast", name: "Seedance 1.0 Pro Fast", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: 4, description: "快速生成，性价比高" },
  ];
}
