import { AIGenerateInput, AIGenerateResult, AIModelInfo } from "@/types";
import { seedanceAdapter } from "./seedance";
import { klingAdapter } from "./kling";
import { jimengAdapter } from "./jimeng";
import { tongyiAdapter } from "./tongyi";

const adapters: Record<string, any> = {
  seedance: seedanceAdapter,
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
    {
      id: "seedance",
      name: "Seedance 2.0",
      provider: "字节跳动",
      types: ["text2video", "image2video"],
      creditsPerTask: 10,
      description: "旗舰级视频生成，画质最佳",
    },
    {
      id: "kling",
      name: "可灵",
      provider: "快手",
      types: ["text2video", "image2video"],
      creditsPerTask: 8,
      description: "视频生成效果领先，支持长视频",
    },
    {
      id: "jimeng",
      name: "即梦",
      provider: "字节跳动",
      types: ["text2image", "image2image", "text2video"],
      creditsPerTask: 5,
      description: "字节生态，图像视频全覆盖",
    },
    {
      id: "tongyi",
      name: "通义万相",
      provider: "阿里云",
      types: ["text2image", "image2video"],
      creditsPerTask: 3,
      description: "性价比之选，适合批量生成",
    },
  ];
}
