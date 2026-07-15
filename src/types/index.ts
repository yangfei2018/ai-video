export type AIType = "text2video" | "image2video" | "text2image" | "image2image";

export interface AIGenerateInput {
  type: AIType;
  model: string;
  prompt?: string;
  imageUrl?: string;
  duration?: number;
  aspectRatio?: string;
  resolution?: string;
  videoMode?: string;
  /** 图片生成条数，默认 1 */
  n?: number;
  /** 图片尺寸档位（1K/2K/4K）或精确像素（如 1024x1024） */
  size?: string;
}

export interface AIGenerateResult {
  taskId: string;
  status: "pending" | "processing" | "completed" | "failed";
  videoUrl?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  error?: string;
}

export interface AIModelAdapter {
  name: string; provider: string; types: AIType[];
  generate(input: AIGenerateInput): Promise<{ externalTaskId: string }>;
  queryStatus(externalTaskId: string): Promise<AIGenerateResult>;
}

export interface AIModelInfo {
  id: string; name: string; provider: string; types: AIType[];
  creditsPerTask: number; description?: string;
}
