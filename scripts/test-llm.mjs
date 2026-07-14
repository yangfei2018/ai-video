/**
 * 豆包 LLM 连通性诊断：node scripts/test-llm.mjs [modelId]
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
for (const f of [".env.local", ".env"]) {
  const p = path.join(__dirname, "..", f);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}

const key = process.env.ARK_API_KEY || process.env.SEEDANCE_API_KEY;
if (!key) { console.error("未找到 API Key"); process.exit(1); }

const candidates = process.argv[2]
  ? [process.argv[2]]
  : [
      process.env.ARK_LLM_MODEL,
      "doubao-seed-2-1-turbo",
      "doubao-seed-2-1-pro",
      "doubao-seed-2-0-pro",
      "doubao-seed-2-0-lite",
      "doubao-seed-2-0-mini",
      "doubao-seed-1-8",
    ].filter(Boolean);

for (const model of candidates) {
  try {
    const res = await fetch("https://ark.cn-beijing.volces.com/api/v3/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model, messages: [{ role: "user", content: "回复OK两个字" }], max_tokens: 16 }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      console.log(`[OK]   ${model} → ${data?.choices?.[0]?.message?.content?.slice(0, 50)}`);
    } else {
      console.log(`[FAIL] ${model} → HTTP ${res.status}: ${data?.error?.message || JSON.stringify(data).slice(0, 200)}`);
    }
  } catch (e) {
    console.log(`[ERR]  ${model} → ${e.message}`);
  }
}
