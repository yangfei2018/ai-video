# 方舟 Seedance 2.0 参数核对结论

> 日期：2026-07-24  
> 用途：对照 `docs/seedance2.0优化方案.md` 示例 JSON，确认现网可接参数，避免硬接未支持字段。  
> 依据：第三方对齐文档（AnyFast / API易 / amux 等对火山原生 `content` 格式的说明）与本仓库 Worker 现网请求体。

---

## 1. 结论摘要

| 文档示例字段 | 方舟/现网支持情况 | 接入建议 |
|--------------|-------------------|----------|
| `negative_prompt`（独立顶层字段） | **未发现**官方独立字段 | **不要传**。把负面语义写成中文「强制约束 / 禁止…」拼进 Prompt |
| `content[].role: first_frame` | **支持**（单图首帧 / 首尾帧模式） | 单张参考图使用 `first_frame` |
| `content[].role: last_frame` | **支持**（与 first_frame 成对） | 有尾帧需求时再接；当前产品未暴露 |
| `content[].role: reference_image` | **支持**（多模态参考，最多约 9 张） | 2+ 张图时全部使用 `reference_image` |
| 单图 `strength` / `motion_strength` | **未发现**稳定公开字段 | **不要写死**；用运镜文案控制运动强度 |
| 模型名 `seedance-2.0-pro` | 与现网 endpoint 命名不一致 | 继续用仓库 `MODEL_MAP`（如 `doubao-seedance-2-0-260128`） |
| `generate_audio` / `seed` / `watermark` | 常见支持 | Worker 已传 watermark；音频按方舟默认即可 |

---

## 2. 现网 Worker 实际发送字段

当前视频任务请求体核心为：

- `model`（endpoint ID）
- `content`：`text` + `image_url`（带 `role`）
- `ratio` / `duration` / `resolution` / `watermark`

**不传** `negative_prompt`、`motion_strength`、单图 `strength`。

单图：`role: first_frame`  
多图：每张 `role: reference_image`，提示词用「图片1」「图片2」指代。

---

## 3. 模式互斥提醒

首尾帧模式（`first_frame` / `last_frame`）与多模态参考模式（`reference_image` / `reference_video` / `reference_audio`）**不要混用**。  
本产品策略：

- 1 张图 → 首帧锚定  
- 2+ 张图 → 多模态参考  

---

## 4. 与优化方案文档的差异

优化方案 4.2 示例中的：

```json
"negative_prompt": "...",
"motion_strength": 0.6,
"reference_images": [{ "strength": 0.85 }]
```

属于**目标态/他站封装形态**，**不是**当前方舟原生必传结构。Phase 1 已改为：

- 负面约束进导演稿正文  
- 主体锁定靠「图片1」文案 + `first_frame` / `reference_image`  
- 运动强度靠分镜运镜描述控制  

若后续方舟控制台/官方 OpenAPI 增加独立字段，再开白名单接入，勿提前写死。
