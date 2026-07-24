/**
 * 投稿前轻量体检（规则引擎，不调 LLM）
 * 用于图生视频 / 导演稿：缺「图片1」、颜色/数量自相矛盾时警告。
 */

export type PromptIssueLevel = "error" | "warning" | "info";

export interface PromptIssue {
  level: PromptIssueLevel;
  code: string;
  message: string;
}

export interface ValidatePromptOptions {
  /** 已上传参考图数量 */
  imageCount?: number;
  /** 是否图生视频模式 */
  imageMode?: boolean;
}

const COLOR_WORDS = [
  "黑", "白", "红", "蓝", "绿", "黄", "粉", "紫", "橙", "灰", "金", "银", "棕", "米",
  "黑色", "白色", "红色", "蓝色", "绿色", "黄色", "粉色", "紫色", "橙色", "灰色",
];

/** 提取「图片N」引用 */
export function extractImageRefs(prompt: string): number[] {
  const refs = new Set<number>();
  const re = /图片\s*(\d+)|@?\s*图\s*(\d+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(prompt))) {
    const n = parseInt(m[1] || m[2], 10);
    if (n >= 1 && n <= 9) refs.add(n);
  }
  return Array.from(refs).sort((a, b) => a - b);
}

function findConflictingColors(prompt: string): string[] | null {
  const found: string[] = [];
  for (const c of COLOR_WORDS) {
    if (prompt.includes(c)) found.push(c);
  }
  // 粗检：同一句里出现两种互斥主色（黑/白、红/蓝等）
  const pairs: [string, string][] = [
    ["黑色", "白色"],
    ["黑", "白"],
    ["红色", "蓝色"],
    ["红", "蓝"],
  ];
  for (const [a, b] of pairs) {
    if (prompt.includes(a) && prompt.includes(b)) {
      // 允许「黑白」搭配描述
      if (/黑白|红蓝/.test(prompt)) continue;
      return [a, b];
    }
  }
  return null;
}

function findQuantityContradiction(prompt: string): string | null {
  const one = /(?:唯一|仅一|只有一|就一)\s*(?:个|件|只|款)?/;
  const multi = /(?:两|三|多)\s*(?:个|件|只|款)|(?:两|三)件套|多件/;
  if (one.test(prompt) && multi.test(prompt)) {
    return "文案同时出现「唯一/仅一」与「多件/两件」类表述，请核对数量";
  }
  return null;
}

/**
 * 校验投稿文案，返回问题列表（可为空）。
 * error 建议阻断或强提示；warning/info 仅提示。
 */
export function validatePromptForSubmit(
  prompt: string,
  options: ValidatePromptOptions = {}
): PromptIssue[] {
  const issues: PromptIssue[] = [];
  const trimmed = prompt.trim();
  if (!trimmed) {
    issues.push({ level: "error", code: "empty", message: "请输入视频描述" });
    return issues;
  }

  const imageCount = options.imageCount ?? 0;
  const imageMode = Boolean(options.imageMode);
  const refs = extractImageRefs(trimmed);

  if (imageMode && imageCount > 0) {
    if (!refs.includes(1) && !/参考图|产品图|首帧|图片1/.test(trimmed)) {
      issues.push({
        level: "warning",
        code: "missing_image1",
        message: "已上传参考图，建议在文案中写明「图片1」为商品主外形并锁定外观",
      });
    }
    const maxRef = refs.length ? Math.max(...refs) : 0;
    if (maxRef > imageCount) {
      issues.push({
        level: "error",
        code: "image_ref_overflow",
        message: `文案引用了图片${maxRef}，但只上传了 ${imageCount} 张图`,
      });
    }
    if (imageCount >= 1 && refs.length === 0) {
      issues.push({
        level: "info",
        code: "suggest_image1",
        message: "商品白底主图建议放在第一张，并在提示词用「图片1」指代",
      });
    }
  }

  const colorConflict = findConflictingColors(trimmed);
  if (colorConflict) {
    issues.push({
      level: "warning",
      code: "color_conflict",
      message: `文案中同时出现「${colorConflict[0]}」与「${colorConflict[1]}」，请确认是否与商品图一致`,
    });
  }

  const qty = findQuantityContradiction(trimmed);
  if (qty) {
    issues.push({ level: "warning", code: "quantity_conflict", message: qty });
  }

  if (trimmed.length > 3500) {
    issues.push({
      level: "warning",
      code: "too_long",
      message: "文案偏长，Seedance 对过长中文提示可能截断，建议精简到 500 字内核心段",
    });
  }

  return issues;
}

/** 是否存在 error 级问题 */
export function hasBlockingIssues(issues: PromptIssue[]): boolean {
  return issues.some((i) => i.level === "error");
}
