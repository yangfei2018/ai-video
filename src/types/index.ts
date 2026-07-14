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
}

export interface AIGenerateResult {
  taskId: string; status: "pending" | "processing" | "completed" | "failed";
  videoUrl?: string; thumbnailUrl?: string; error?: string;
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
