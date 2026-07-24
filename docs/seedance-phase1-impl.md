# Seedance Phase 1 实现说明

> 路径：单次投稿增强为主（已确认，不做一期多分镜拼接）

## 已落地

| 能力 | 落点 |
|------|------|
| 导演重写（图片1 + 黄金三段 + 强制约束） | `llm-enhancer.ts` `enhanceMode=director`；API `mode=director`；创作页「导演重写」 |
| 轻润色（与导演分离） | 仍为 `mode=enhance` /「AI 润色」 |
| 投稿前规则体检 | `prompt-validator.ts`；创作页实时提示 + 生成前阻断 error |
| 测款 / 终稿文案 | 创作页：省积分 / 快速测款 / 高清终稿 → 映射 Fast·720P / 2.0·1080P |
| 单图首帧锁定 | `buildSeedanceImageContent`：1 张 `first_frame`，多图 `reference_image` |

## Phase 2（同批）

| 能力 | 落点 |
|------|------|
| 电商向导表单 | `EcommerceWizard` + API `mode=wizard` |
| 精品模板库 | `ecommerce-templates.ts`；可选 `npx tsx scripts/seed-ecommerce-templates.ts` 入库 |

## 方舟参数

见 [seedance-ark-params.md](./seedance-ark-params.md)：不传独立 `negative_prompt` / `strength`；`first_frame` 可用。

## 硬约束

生成链路仍原文直投；优化只发生在润色 / 导演重写 / 向导填槽写回输入框之后。
