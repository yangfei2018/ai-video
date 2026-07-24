/**
 * Seedance 共享配置（Worker 与文档对齐用）
 * TypeScript 侧见 src/lib/ai/seedance-config.ts — 必须保持 MODEL_MAP 一致
 */

export const SEEDANCE_API_BASE = "https://ark.cn-beijing.volces.com/api/v3";

/** Seedance 2.0 多模态参考图上限 */
export const MAX_REFERENCE_IMAGES = 9;

/**
 * 从 inputConfig / 请求体归一化图片列表（兼容旧字段 imageUrl）
 * @param {{ imageUrl?: string, imageUrls?: string[] }} cfg
 * @returns {string[]}
 */
export function normalizeImageUrls(cfg = {}) {
  const fromArr = Array.isArray(cfg.imageUrls)
    ? cfg.imageUrls.filter((u) => typeof u === "string" && u.trim())
    : [];
  if (fromArr.length) return fromArr.slice(0, MAX_REFERENCE_IMAGES);
  if (typeof cfg.imageUrl === "string" && cfg.imageUrl.trim()) {
    return [cfg.imageUrl.trim()];
  }
  return [];
}

/**
 * 组装 Seedance content 中的图片项。
 * - 1 张：role=first_frame（单图锚定商品主外形，与方舟图生视频首帧模式一致）
 * - 2+ 张：全部 role=reference_image（多模态参考，提示词用「图片1」「图片2」指代）
 * @param {string[]} imageUrls
 * @returns {Array<Record<string, unknown>>}
 */
export function buildSeedanceImageContent(imageUrls = []) {
  const urls = normalizeImageUrls({ imageUrls }).slice(0, MAX_REFERENCE_IMAGES);
  const multi = urls.length > 1;
  return urls.map((url) => {
    const item = {
      type: "image_url",
      image_url: { url },
      role: multi ? "reference_image" : "first_frame",
    };
    return item;
  });
}

/** 内部 ID → 火山方舟 endpoint ID */
export const MODEL_MAP = {
  "seedance-2.0": "doubao-seedance-2-0-260128",
  "seedance-2.0-fast": "doubao-seedance-2-0-fast-260128",
  "seedance-2.0-mini": "doubao-seedance-2-0-mini-260128",
  "seedance-1.5-pro": "doubao-seedance-1-5-pro-251215",
  "seedance-1.0-pro": "doubao-seedance-1-0-pro-250528",
  "seedance-1.0-pro-fast": "doubao-seedance-1-0-pro-fast-251015",
  "seedance-1.0-lite-t2v": "doubao-seedance-1-0-lite-t2v-250428",
  "seedance-1.0-lite-i2v": "doubao-seedance-1-0-lite-i2v-250428",
};

/** videoMode → 分辨率 / 模型偏好覆盖 */
export const VIDEO_MODE_PRESETS = {
  standard: { resolutionBias: null },
  pro: { resolutionBias: "1080P", preferModel: "seedance-2.0" },
  fast: { resolutionBias: "720P", preferModel: "seedance-2.0-fast" },
};

/**
 * @param {object} cfg
 * @param {string} [cfg.model]
 * @param {string} [cfg.videoMode]
 * @param {number} [cfg.duration]
 * @param {string} [cfg.resolution]
 * @param {string} [cfg.aspectRatio]
 */
export function resolveGenerationParams(cfg = {}) {
  const videoMode = cfg.videoMode || "standard";
  const preset = VIDEO_MODE_PRESETS[videoMode] || VIDEO_MODE_PRESETS.standard;

  let model = cfg.model || "seedance-1.0-pro-fast";
  if (videoMode === "pro" && preset.preferModel) model = preset.preferModel;
  if (videoMode === "fast" && !cfg.model?.includes("fast") && preset.preferModel) {
    // 仅当用户未显式选 fast 档时，极速模式可落到 2.0-fast；若已选具体模型则保留
    if (!cfg.model || cfg.model === "seedance-1.0-pro-fast") model = preset.preferModel;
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
  if (String(resolution).toUpperCase() === "4K") {
    resolution = "1080P";
  }

  const endpointId = MODEL_MAP[model] || MODEL_MAP["seedance-1.0-pro-fast"];
  const aspectRatio = cfg.aspectRatio || "16:9";

  return {
    model,
    endpointId,
    duration,
    resolution,
    aspectRatio,
    videoMode,
    watermark: false,
  };
}
