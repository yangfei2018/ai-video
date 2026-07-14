# 模板数据运维手册（给线上 AI / 运维执行）

> **目标读者**：在服务器上协助操作本项目的 AI Agent 或运维人员。  
> **原则**：只改模板相关数据；优先用 `scripts/templates-cli.ts`（幂等）；执行前先 `status` / `list` 确认现状；执行后用接口或 `list` 验证。

---

## 0. 给 AI 的一句话任务卡

把下面整段复制给服务器上的 AI：

```text
请阅读并严格按仓库文档 docs/templates/ops.md 操作本项目的电商视频模板数据。
工作目录：/opt/ai-video（若路径不同以实际部署目录为准）。
先执行: npx tsx scripts/templates-cli.ts status
若 templates=0，再执行: npx tsx scripts/templates-cli.ts seed-demo
然后 list 确认；需要自定义模板时按文档「新增模板」用 JSON upsert。
不要删除数据库；不要改 .env 里的密钥；不要跑会重复插入报错的 scripts/seed.ts（旧脚本非幂等）。
完成后报告：分类数、模板数、本次新建/更新的 title 与 id。
```

---

## 1. 概念与数据流

模板不是写死在前端，而是存在 PostgreSQL。

| 环节 | 说明 |
|------|------|
| 列表页 `/templates` | `GET /api/templates` → `Template` 表（`isActive=true`） |
| 详情 `/templates/[id]` | `GET /api/templates/[id]` |
| 使用模板 | 跳转 `/create?template=<id>` |
| 创作页 | 读取模板 `config.duration` / `aspectRatio` / `scriptSkeleton` |
| 生成 | 请求带 `templateId` + `scriptSkeleton`，增强器按骨架写分镜 |

**核心字段 `config.scriptSkeleton`**：英文分镜骨架。用户换商品图/卖点后，镜头结构仍按骨架走——这是接近 wocreate「一键同款」的关键。

---

## 2. 环境前提

```bash
cd /opt/ai-video          # 改成实际路径
# 确认 DATABASE_URL 已可用（.env / .env.production）
# 确认 Prisma Client 已生成；没有则: npx prisma generate
```

依赖：Node.js、项目已 `pnpm install`/`npm install`、本机可跑 `npx tsx`。

---

## 3. CLI 命令速查（推荐唯一入口）

脚本：`scripts/templates-cli.ts`（**可反复执行，不会因分类已存在而失败**）。

| 命令 | 作用 |
|------|------|
| `status` | 看分类数、模板总数、上架数 |
| `list` | 列出全部模板摘要（JSON） |
| `get --id <id>` | 查单条完整记录 |
| `seed-demo` | 幂等导入 8 分类 + 12 示例模板 |
| `ensure-categories` | 仅确保分类存在 |
| `upsert --file <path.json>` | 按 JSON 新建或更新（按 id 或 title 匹配） |
| `activate --id <id>` | 上架 |
| `deactivate --id <id>` | 下架（不删数据） |
| `set-cover --id <id> --url <https://...>` | 设置封面图 |

示例：

```bash
npx tsx scripts/templates-cli.ts status
npx tsx scripts/templates-cli.ts seed-demo
npx tsx scripts/templates-cli.ts list
npx tsx scripts/templates-cli.ts upsert --file docs/templates/examples/one-template.json
npx tsx scripts/templates-cli.ts upsert --file docs/templates/examples/batch-templates.json
```

---

## 4. 推荐操作流程

### 4.1 线上模板为空（首次灌数）

```bash
cd /opt/ai-video
npx tsx scripts/templates-cli.ts status
# 期望输出类似: { "categories": 0, "templates": 0, ... }

npx tsx scripts/templates-cli.ts seed-demo
npx tsx scripts/templates-cli.ts list
```

验证（可选）：

```bash
curl -s "http://127.0.0.1:3000/api/templates?pageSize=20" | head -c 500
# 或打开 https://你的域名/templates
```

### 4.2 新增一个自定义模板

1. 写 JSON（可参考 `docs/templates/examples/one-template.json`）。
2. 放到服务器临时路径或仓库 `docs/templates/examples/`。
3. 执行：

```bash
npx tsx scripts/templates-cli.ts upsert --file /path/to/your-template.json
```

4. `list` 或 `get --id` 确认；浏览器打开 `/templates`。

**匹配规则（幂等）**：

- JSON 含 `id` 且库中存在 → **更新**
- 否则按 **title 精确匹配** → 有则更新，无则新建
- 分类若不存在 → 脚本会自动 `ensure-categories`，但仍需使用下列合法 `categorySlug`

### 4.3 批量新增/更新

使用数组或 `{ "templates": [ ... ] }`（见 `docs/templates/examples/batch-templates.json`），同一命令 `upsert --file`。

### 4.4 补封面图

模板可先无封面（前端会占位），有图后：

```bash
npx tsx scripts/templates-cli.ts set-cover --id <模板id> --url "https://cdn.example.com/covers/dress.jpg"
```

要求：公网可访问的 `http(s)` 图片 URL。

### 4.5 下架 / 重新上架

```bash
npx tsx scripts/templates-cli.ts deactivate --id <id>
npx tsx scripts/templates-cli.ts activate --id <id>
```

**禁止**：直接 `DELETE` 模板（可能关联历史生成记录）。默认只改 `isActive`。

---

## 5. JSON Schema（upsert 用）

### 单条

```json
{
  "id": "可选_已有则更新",
  "title": "必填_唯一建议",
  "description": "列表/详情说明",
  "categorySlug": "fashion",
  "tags": ["女装", "竖屏"],
  "thumbnailUrl": null,
  "previewVideoUrl": null,
  "sortOrder": 10,
  "isActive": true,
  "config": {
    "type": "商品展示",
    "duration": 10,
    "aspectRatio": "9:16",
    "scriptSkeleton": "[HOOK - 2s] ... [SHOWCASE - 4s] ... [DETAIL - 2s] ... [FINALE - 2s] ..."
  }
}
```

### 批量

```json
{ "templates": [ { "...": "同上" }, { "...": "..." } ] }
```

### 合法 `categorySlug`

| slug | 名称 |
|------|------|
| `fashion` | 服饰时尚 |
| `beauty` | 美妆护肤 |
| `food` | 食品饮料 |
| `3c` | 3C数码 |
| `home` | 家居生活 |
| `sport` | 运动户外 |
| `shoes-bags` | 鞋包配饰 |
| `baby-pet` | 母婴宠物 |

### `config` 约定

| 字段 | 类型 | 说明 |
|------|------|------|
| `type` | string | 展示标签，如 商品展示 / UGC种草 / 产品测评 |
| `duration` | number | 默认时长秒数，创作页会带入（常用 10 或 15） |
| `aspectRatio` | string | `9:16` / `16:9` / `1:1` / `4:3` |
| `scriptSkeleton` | string | **英文**分镜骨架，强烈建议填写 |

### `scriptSkeleton` 写法建议

- 总时长与 `config.duration` 大致对齐（10s 用 3～4 段，别写满五段又只生成 5s）。
- 标签可用：`[HOOK]` / `[SHOWCASE]` / `[DETAIL]` / `[LIFESTYLE]` / `[FINALE]`。
- 描述运镜与光影；**不要写死具体商品名**（留给用户卖点替换）。
- 语言用英文（Seedance 更稳）；前端可另做中文展示。

最短可用示例：

```text
[HOOK - 2s] Scroll-stopping lifestyle flash with product in frame.
[SHOWCASE - 4s] Smooth orbit and multi-angle product reveal.
[DETAIL - 2s] Macro on key material or logo.
[FINALE - 2s] Hero angle hold, soft light flare.
Clean commercial lighting, consistent product identity.
```

若省略 `scriptSkeleton`，CLI 会按分类填入内置默认骨架。

---

## 6. 表结构对照（Prisma）

**TemplateCategory**

- `id`, `name`, `slug`(唯一), `icon`, `parentId`

**Template**

- `id`, `title`, `description`
- `categoryId` → Category
- `tags` string[]
- `thumbnailUrl`, `previewVideoUrl`
- `config` Json（见上）
- `sortOrder`, `isActive`, `usageCount`
- `createdAt`, `updatedAt`

---

## 7. 不要做的事

| 禁止 | 原因 |
|------|------|
| 重复跑旧的 `npx tsx scripts/seed.ts` | 分类 `slug` 唯一，二次执行易直接报错；且可能重复插模板 |
| 清空整张 `Template` / 生产库 | 不可逆，文档不授权 |
| 改用户积分 / 支付相关表 | 超出模板运维范围 |
| 把 data URL 写进 `thumbnailUrl` | 前端/图床需要公网 URL |
| 中文整段当 `scriptSkeleton` 提交模型 | 效果差；骨架请用英文 |

---

## 8. 验收清单

- [ ] `status` 中 `categories >= 8` 且 `active > 0`
- [ ] `/templates` 能看到卡片标题与分类
- [ ] 点进详情 →「使用模板生成」跳到 `/create?template=...`
- [ ] 创作页出现「已应用模板」且带默认时长/比例
- [ ] （可选）生成时日志/库里的 prompt 含骨架镜头关键词

---

## 9. 故障排查

| 现象 | 处理 |
|------|------|
| `templates=0` | 跑 `seed-demo` |
| `未知分类 slug` | 跑 `ensure-categories`，检查 JSON 的 `categorySlug` |
| `文件不存在` | 用绝对路径，或相对**项目根目录**路径 |
| Prisma / DB 连接失败 | 检查 `DATABASE_URL`、Postgres 是否启动 |
| 列表仍空但库里有数据 | 查 `isActive` 是否为 false；前端是否连错环境 API |
| upsert 总更新同一条 | title 冲突；换新 title 或带明确 `id` |

---

## 10. 文件索引

| 路径 | 用途 |
|------|------|
| [docs/templates/ops.md](ops.md) | 本手册 |
| [docs/templates/examples/one-template.json](examples/one-template.json) | 单条示例 |
| [docs/templates/examples/batch-templates.json](examples/batch-templates.json) | 批量示例 |
| [scripts/templates-cli.ts](../../scripts/templates-cli.ts) | 运维 CLI |
| [src/app/api/templates/route.ts](../../src/app/api/templates/route.ts) | 列表 API |
| [src/app/api/templates/[id]/route.ts](../../src/app/api/templates/[id]/route.ts) | 详情 API |

---

## 11. 更新记录

- 2026-07-14：初版。提供幂等 CLI + JSON 约定 + 给线上 AI 的任务卡。旧 `scripts/seed.ts` 仅作历史参考，模板运维请用本 CLI。
