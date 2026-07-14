/** Seedance 共享配置 — 与 shared/seedance-config.mjs 保持同步 */

export const SEEDANCE_API_BASE = "https://ark.cn-beijing.volces.com/api/v3";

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
  pro: { resolutionBias: "4K", preferModel: "seedance-2.0" },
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
    resolution = isSeedance2 ? "4K" : "1080P";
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
