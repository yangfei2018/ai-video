/** Seedream 共享配置 — 与 src/lib/ai/seedream-config.ts 保持同步 */

export const SEEDREAM_API_BASE =
  process.env.ARK_API_BASE || process.env.SEEDANCE_API_BASE || "https://ark.cn-beijing.volces.com/api/v3";

export const SEEDREAM_MODEL_MAP = {
  "seedream-5.0-pro": process.env.SEEDREAM_MODEL_50 || "doubao-seedream-5-0-pro-260628",
  "seedream-5.0": process.env.SEEDREAM_MODEL_50_FREE || "doubao-seedream-5-0-260128",
  "seedream-4.5": process.env.SEEDREAM_MODEL_45 || "doubao-seedream-4-5-251128",
  "seedream-4.0": process.env.SEEDREAM_MODEL || "doubao-seedream-4-0-250828",
};

const SIZE_BY_RATIO = {
  "1:1": { "1K": "1024x1024", "2K": "2048x2048", "4K": "4096x4096" },
  "9:16": { "1K": "768x1344", "2K": "1440x2592", "4K": "2160x3840" },
  "16:9": { "1K": "1344x768", "2K": "2592x1440", "4K": "3840x2160" },
  "4:3": { "1K": "1152x864", "2K": "2304x1728", "4K": "4096x3072" },
  "3:4": { "1K": "864x1152", "2K": "1728x2304", "4K": "3072x4096" },
};

function normalizeTier(raw) {
  const u = String(raw || "2K").toUpperCase();
  if (u === "1K" || u === "2K" || u === "4K") return u;
  return "2K";
}

export function resolveImageParams(cfg = {}) {
  const model = cfg.model && SEEDREAM_MODEL_MAP[cfg.model] ? cfg.model : "seedream-5.0-pro";
  const aspectRatio = cfg.aspectRatio || "9:16";
  const n = Math.min(Math.max(Number(cfg.n) || 1, 1), 4);

  let sizeTier = "2K";
  let size;

  if (cfg.size && /^\d+x\d+$/i.test(cfg.size)) {
    size = cfg.size.toLowerCase();
    sizeTier = normalizeTier();
  } else {
    sizeTier = normalizeTier(cfg.size);
    // Seedream 5.0 系列最低要求 3686400 像素，1K 不满足，强制升级到 2K
    if ((model.startsWith("seedream-5.0") || model.startsWith("seedream-5-0")) && sizeTier === "1K") {
      sizeTier = "2K";
    }
    const table = SIZE_BY_RATIO[aspectRatio] || SIZE_BY_RATIO["9:16"];
    size = table[sizeTier];
  }

  return {
    model,
    endpointId: SEEDREAM_MODEL_MAP[model] || SEEDREAM_MODEL_MAP["seedream-5.0-pro"],
    aspectRatio,
    size,
    sizeTier,
    n,
    watermark: false,
  };
}
