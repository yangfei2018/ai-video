/**
 * 火山方舟豆包 LLM 客户端（Chat Completions）
 * 复用 SEEDANCE_API_KEY（同为方舟 API Key），可用 ARK_API_KEY 单独覆盖。
 */

const ARK_API_BASE = process.env.ARK_API_BASE || "https://ark.cn-beijing.volces.com/api/v3";
// 不带版本日期后缀时方舟自动路由到最新版本；可用 ARK_LLM_MODEL 覆盖
const DEFAULT_LLM_MODEL = process.env.ARK_LLM_MODEL || "doubao-seed-2-1-turbo";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  /** 单次请求超时（毫秒），默认 20s */
  timeoutMs?: number;
  /** 失败重试次数（不含首次），默认 1 */
  retries?: number;
}

function apiKey(): string {
  return process.env.ARK_API_KEY || process.env.SEEDANCE_API_KEY || "";
}

export function isLLMConfigured(): boolean {
  return Boolean(apiKey());
}

/** 调用豆包 chat completions，返回首条回复文本 */
export async function chatComplete(messages: ChatMessage[], options: ChatOptions = {}): Promise<string> {
  const key = apiKey();
  if (!key) throw new Error("未配置 ARK_API_KEY / SEEDANCE_API_KEY");

  const { model = DEFAULT_LLM_MODEL, temperature = 0.7, maxTokens = 1024, timeoutMs = 20000, retries = 1 } = options;

  let lastError: Error = new Error("LLM 调用失败");
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${ARK_API_BASE}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model,
          messages,
          temperature,
          max_tokens: maxTokens,
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || `LLM API ${res.status}`);
      }
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content;
      if (typeof text !== "string" || !text.trim()) throw new Error("LLM 返回为空");
      return text.trim();
    } catch (e: unknown) {
      lastError = e instanceof Error ? e : new Error(String(e));
      if (lastError.name === "AbortError") lastError = new Error(`LLM 请求超时（${timeoutMs}ms）`);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}
