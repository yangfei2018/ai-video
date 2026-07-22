/**
 * 视频生成积分计价 — 与 shared/video-credits.mjs 保持同步
 *
 * 旗舰：积分 = 每5秒单价[分辨率] × (时长/5)
 * Fast ×0.7 · Mini ×0.5；已去掉 4K
 */

export const VIDEO_RESOLUTIONS = ["480P", "720P", "1080P"] as const;
export type VideoResolution = (typeof VIDEO_RESOLUTIONS)[number];

export const VIDEO_DEFAULTS = {
  duration: 15,
  resolution: "480P" as VideoResolution,
  aspectRatio: "9:16",
};

/** 旗舰每 5 秒单价 */
export const VIDEO_CREDIT_UNIT_PER_5S: Record<VideoResolution, number> = {
  "480P": 8,
  "720P": 16,
  "1080P": 22,
};

/** Seedance 2.x 相对旗舰系数 */
export const VIDEO_MODEL_CREDIT_FACTOR: Record<string, number> = {
  "seedance-2.0": 1,
  "seedance-2.0-fast": 0.7,
  "seedance-2.0-mini": 0.5,
};

/** 非 2.x 模型的固定积分 */
export const VIDEO_FLAT_CREDITS: Record<string, number> = {
  "seedance-1.5-pro": 10,
  "seedance-1.0-pro": 6,
  "seedance-1.0-pro-fast": 4,
  "seedance-1.0-lite-t2v": 2,
  "seedance-1.0-lite-i2v": 2,
};

export function normalizeVideoResolution(resolution?: string | null): VideoResolution {
  const r = String(resolution || VIDEO_DEFAULTS.resolution).toUpperCase();
  if (r === "4K" || r === "2160P") return "1080P";
  if ((VIDEO_RESOLUTIONS as readonly string[]).includes(r)) return r as VideoResolution;
  return VIDEO_DEFAULTS.resolution;
}

export function normalizeVideoDuration(duration?: string | number | null): number {
  const n = typeof duration === "number" ? duration : parseInt(String(duration ?? ""), 10);
  if (n === 5 || n === 10 || n === 15) return n;
  if (Number.isFinite(n) && n > 0) {
    if (n <= 5) return 5;
    if (n <= 10) return 10;
    return 15;
  }
  return VIDEO_DEFAULTS.duration;
}

export function calcVideoCredits(opts: {
  model?: string;
  resolution?: string | null;
  duration?: string | number | null;
} = {}): number {
  const model = opts.model || "seedance-2.0";

  if (Object.prototype.hasOwnProperty.call(VIDEO_FLAT_CREDITS, model)) {
    return VIDEO_FLAT_CREDITS[model];
  }

  const resolution = normalizeVideoResolution(opts.resolution);
  const duration = normalizeVideoDuration(opts.duration);
  const unit = VIDEO_CREDIT_UNIT_PER_5S[resolution];
  const base = unit * (duration / 5);
  const factor = VIDEO_MODEL_CREDIT_FACTOR[model] ?? 1;
  return Math.max(1, Math.round(base * factor));
}
