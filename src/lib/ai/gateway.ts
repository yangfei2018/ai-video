import { AIGenerateInput, AIGenerateResult, AIModelInfo } from "@/types";
import { seedanceAdapter } from "./seedance";
import { klingAdapter } from "./kling";
import { jimengAdapter } from "./jimeng";
import { tongyiAdapter } from "./tongyi";

const adapters: Record<string, any> = {
  // 已开通（火山方舟）
  "seedance-1.5-pro": seedanceAdapter,
  "seedance-1.0-pro": seedanceAdapter,
  "seedance-1.0-pro-fast": seedanceAdapter,
  "seedance-1.0-lite-t2v": seedanceAdapter,
  "seedance-1.0-lite-i2v": seedanceAdapter,
  // 待开通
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
    { id: "seedance-1.5-pro", name: "Seedance 1.5 Pro", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: 10, description: "支持有声视频 · 剩余200万tokens" },
    { id: "seedance-1.0-pro", name: "Seedance 1.0 Pro", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: 6, description: "经典旗舰 · 剩余200万tokens" },
    { id: "seedance-1.0-pro-fast", name: "Seedance 1.0 Pro Fast", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: 4, description: "快速生成 · 剩余200万tokens · 推荐" },
    { id: "seedance-1.0-lite-t2v", name: "Seedance 1.0 Lite (文生视频)", provider: "字节跳动", types: ["text2video"], creditsPerTask: 2, description: "轻量文生视频 · 剩余200万tokens" },
    { id: "seedance-1.0-lite-i2v", name: "Seedance 1.0 Lite (图生视频)", provider: "字节跳动", types: ["image2video"], creditsPerTask: 2, description: "轻量图生视频 · 剩余200万tokens" },
  ];
}
