/**
 * 导出 A/B Prompt 对比文本（不调用视频 API）
 *
 * 直接复用主代码 enhancer（无逻辑副本）：
 * - B 组走 enhancePromptSmart：配置了 ARK/SEEDANCE Key 时用豆包 LLM，否则自动降级规则引擎
 *
 * 用法: npx tsx scripts/eval-prompt-ab.ts
 * 仅规则引擎（跳过 LLM）: npx tsx scripts/eval-prompt-ab.ts --rules-only
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { enhancePrompt } from "../src/lib/prompt-enhancer";
import { enhancePromptSmart } from "../src/lib/ai/llm-enhancer";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rulesOnly = process.argv.includes("--rules-only");

// 与 docs/eval/ab-protocol.md 固定变量一致
const ASPECT_RATIO = "9:16";
const DURATION = 10;
const RESOLUTION = "1080P";

const samples = [
  { id: "fashion-dress", category: "fashion", raw: "夏季碎花连衣裙，轻薄透气，适合海边度假" },
  { id: "beauty-serum", category: "beauty", raw: "玻尿酸精华液，补水保湿，细腻质地" },
  { id: "electronics-earbuds", category: "electronics", raw: "降噪蓝牙耳机，长续航，金属质感" },
];

async function main() {
  const outDir = path.join(__dirname, "..", "docs", "eval", "outputs");
  fs.mkdirSync(outDir, { recursive: true });

  const lines = [
    "# Prompt A/B Export",
    "",
    `Generated: ${new Date().toISOString()}`,
    `Fixed vars: ${ASPECT_RATIO} / ${DURATION}s / ${RESOLUTION} (see docs/eval/ab-protocol.md)`,
    "",
  ];

  for (const s of samples) {
    const groupA = s.raw;
    let groupB: string;
    let bSource: string;

    if (rulesOnly) {
      groupB = enhancePrompt(s.raw, {
        aspectRatio: ASPECT_RATIO,
        duration: DURATION,
        resolution: RESOLUTION,
        category: s.category,
      });
      bSource = "rules (forced)";
    } else {
      const result = await enhancePromptSmart(s.raw, {
        aspectRatio: ASPECT_RATIO,
        duration: DURATION,
        resolution: RESOLUTION,
        category: s.category,
      });
      groupB = result.promptZh || result.prompt;
      bSource = result.source;
    }

    lines.push(`## ${s.id}`);
    lines.push("");
    lines.push("### A — raw");
    lines.push("```");
    lines.push(groupA);
    lines.push("```");
    lines.push("");
    lines.push(`### B — enhancePromptSmart (source: ${bSource})`);
    lines.push("```");
    lines.push(groupB);
    lines.push("```");
    lines.push("");
    lines.push("### C — (paste handcrafted / Wocreate-style script here)");
    lines.push("```");
    lines.push("");
    lines.push("```");
    lines.push("");
    console.log(`[eval] ${s.id}: B source = ${bSource}`);
  }

  const outFile = path.join(outDir, `prompt-ab-${Date.now()}.md`);
  fs.writeFileSync(outFile, lines.join("\n"), "utf8");
  console.log(`Wrote ${outFile}`);
  console.log("Protocol: docs/eval/ab-protocol.md");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
