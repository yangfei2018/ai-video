/** Seedance 共享配置 — 与 shared/seedance-config.mjs 保持同步 */

export const SEEDANCE_API_BASE = "https://ark.cn-beijing.volces.com/api/v3";

/** Seedance 2.0 多模态参考图上限 */
export const MAX_REFERENCE_IMAGES = 9;

/** 从 inputConfig / 请求体归一化图片列表（兼容旧字段 imageUrl） */
export function normalizeImageUrls(cfg: {
  imageUrl?: string | null;
  imageUrls?: unknown;
} = {}): string[] {
  const fromArr = Array.isArray(cfg.imageUrls)
    ? cfg.imageUrls.filter((u): u is string => typeof u === "string" && !!u.trim())
    : [];
  if (fromArr.length) return fromArr.map((u) => u.trim()).slice(0, MAX_REFERENCE_IMAGES);
  if (typeof cfg.imageUrl === "string" && cfg.imageUrl.trim()) {
    return [cfg.imageUrl.trim()];
  }
  return [];
}

/**
 * 组装 Seedance content 中的图片项。
 * - 1 张：保持旧图生视频行为（不带 role）
 * - 2+ 张：全部 role=reference_image（提示词用「图片1」「图片2」指代）
 */
export function buildSeedanceImageContent(
  imageUrls: string[] = []
): Array<Record<string, unknown>> {
  const urls = normalizeImageUrls({ imageUrls }).slice(0, MAX_REFERENCE_IMAGES);
  const multi = urls.length > 1;
  return urls.map((url) => {
    const item: Record<string, unknown> = {
      type: "image_url",
      image_url: { url },
    };
    if (multi) item.role = "reference_image";
    return item;
  });
}

export const MODEL_MAP: Record<string, string> = {
  "seedance-2.0": "doubao-seedance-2-0-260128",
  "seedance-2.0-fast": "doubao-seedance-2-0-fast-260128",
  "seedance-2.0-mini": "doubao-seedance-2-0-mini-260128",
  "seedance-1.5-pro": "doubao-seedance-1-5-pro-251215",
  "seedance-1.0-pro": "doubao-seedance-1-0-pro-250528",
  "seedance-1.0-pro-fast": "doubao-seedance-1-0-pro-fast-251015",
  "seedance-1.0-lite-t2v": "doubao-seedance-1-0-lite-t2v-250428",
  "seedance-1.0-lite-i2v": "doubao-seedance-1-0-lite-i2v-250428",
};

export type VideoMode = "standard" | "pro" | "fast";

export const VIDEO_MODE_PRESETS: Record<
  VideoMode,
  { resolutionBias: string | null; preferModel?: string }
> = {
  standard: { resolutionBias: null },
  pro: { resolutionBias: "1080P", preferModel: "seedance-2.0" },
  fast: { resolutionBias: "720P", preferModel: "seedance-2.0-fast" },
};

export interface GenerationParamsInput {
  model?: string;
  videoMode?: string;
  duration?: number;
  resolution?: string;
  aspectRatio?: string;
}

export interface ResolvedGenerationParams {
  model: string;
  endpointId: string;
  duration: number;
  resolution: string;
  aspectRatio: string;
  videoMode: string;
  watermark: false;
}

export function resolveGenerationParams(cfg: GenerationParamsInput = {}): ResolvedGenerationParams {
  const videoMode = (cfg.videoMode || "standard") as VideoMode;
  const preset = VIDEO_MODE_PRESETS[videoMode] || VIDEO_MODE_PRESETS.standard;

  let model = cfg.model || "seedance-1.0-pro-fast";
  if (videoMode === "pro" && preset.preferModel) model = preset.preferModel;
  if (
    videoMode === "fast" &&
    preset.preferModel &&
    (!cfg.model || cfg.model === "seedance-1.0-pro-fast")
  ) {
    model = preset.preferModel;
  }

  const isSeedance2 = model.startsWith("seedance-2");
  const isSeedance15 = model.startsWith("seedance-1.5");
  const maxDuration = isSeedance2 ? 30 : isSeedance15 ? 15 : 12;
  const duration = Math.min(cfg.duration || 5, maxDuration);

  let resolution = cfg.resolution;
  if (preset.resolutionBias && videoMode !== "standard") {
    resolution = preset.resolutionBias;
  }
  if (!resolution) {
    resolution = isSeedance2 ? "480P" : "1080P";
  }
  // 已下线 4K：落到 1080P
  if (String(resolution).toUpperCase() === "4K") {
    resolution = "1080P";
  }

  return {
    model,
    endpointId: MODEL_MAP[model] || MODEL_MAP["seedance-1.0-pro-fast"],
    duration,
    resolution,
    aspectRatio: cfg.aspectRatio || "16:9",
    videoMode,
    watermark: false,
  };
}
