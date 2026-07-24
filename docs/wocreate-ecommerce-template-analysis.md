# 沃创电商模板能力分析（基于线上产品与 API 观察）

> 日期：2026-07-20  
> 状态：分析稿，**不涉及本仓库编码**  
> 观察方式：已登录态浏览 `wocreate.ai` + 前端路由/接口探测（不含密钥与隐私数据）

---

## 1. 结论先说

沃创的「电商模板」**不是**简单的「一段固定提示词 + 封面图」。

更准确的模型是：

```text
验证过的成片样例
  + 结构化导演 Prompt（强商品锁定 / 分镜 / 口播 / 本地化）
  + 商品参考图（@图片1）
  + 生成参数（模型 / 时长 / 分辨率 / 比例 / 语种 / 国家）
  + 「换品复用」工作流（上传你的商品图 → 套同一套叙事骨架再生成）
```

也就是：**模板 = 可复用的「电商短视频生产配方」**，底层仍可调用 Seedance 2.0，但用户几乎不从零写提示词。

这解释了为何「同模型」时，沃创侧观感更稳：模板里已经把**产品锁定、叙事结构、口播节奏、画面纯净约束**写死了。

---

## 2. 产品侧看到的模块（UI）

侧栏「电商专题」下至少包含（前端路由可对应）：

| 入口（观察） | 路由线索 | 作用（推断） |
|---|---|---|
| 模板复刻（精选） | `/wc-template-replication` | 行业精品热榜：看样片 → 一键复刻 |
| 商品详情图 | `/wc-product-detail-image` | 电商详情页主图/卖点图生成 |
| 多图融合 | `/wc-multi-image-fusion` | 多素材合成场景 |
| 万物替换 | `/wc-object-replacement` | 换主体/换背景类编辑 |
| 智能抠图 | `/wc-smart-matting` | 抠图预处理 |

另外还有一条更强的「爆款创作 Agent」链路：`/wc-agent-creator`

- 顶部能力：**拆解 / 复刻 / 裂变**
- 输入：商品素材 / 商品链接
- 下方「创作者分享」广场：按内容类型筛选，卡片上有 **「复刻同款」**

内容类型枚举（接口 `common/downList?type=videoType`）：

- `UGC_SEEDING` 种草  
- `PRODUCT_PITCH` 产品口播  
- `PRODUCT_DEMO` 产品演示  
- `PAIN_POINT_SOLVE` 痛点解决  
- `BEFORE_AFTER` 前后对比  
- `REACTION_SHOW` 反应展示  
- `STORY_TELLING` 故事讲述  
- `TOURISM` 文旅  

本地化维度：

- 国家：`CN / US / GB / TH` …  
- 语种：`CHINESE / ENGLISH / THAI` …

这说明模板不只是「镜头好看」，还带 **市场/语言适配**。

---

## 3. 后端能力拆解（API 观察）

域名：`https://api.wocreate.ai`

### 3.1 精品模板体系（电商专题 · 模板复刻）

| 接口（路径片段） | 作用 |
|---|---|
| `ecommerceSpecial/pageTemplateCategory` | 品类树：美妆时尚、服饰穿搭、节日好物、鞋靴箱包、母婴宠物、居家日用、食品保健、家具家电、3C 数码… |
| `ecommerceSpecial/getTemplateCategoryDetail/{id}` | 品类详情 |
| `ecommerceSpecial/pageTemplateCategoryTemplates` | 某品类下的模板列表 |
| `ecommerceSpecial/pageTemplateSystem` | 「行业精品热榜」模板流 |
| `ecommerceSpecial/boutiqueTemplateGeneration` | 精品模板生成（需完整生成参数） |
| `ecommerceSpecial/videoCreation` | 电商视频创建入口（参数校验严格） |
| `ecommerceSpecial/listProductImagesByUrl` | 商品链接抽图（URL 商品分析相关） |
| `ecommerceSpecial/pageHotAd` / `listHotAdCategory` | TikTok 热广告素材池（外部创意中心） |
| `ecommerceSpecial/listHotProduct` | 热品类/热商品索引 |

精品模板列表字段（观察样例）大致包括：

- `media` / `mediaCover`：示范成片与封面  
- `productImage` / `productImages`：原商品参考图  
- `videoType`：内容类型（如 `PRODUCT_DEMO`）  
- `model`：如 `SEEDANCE2_0_MULTIMODAL_RH`  
- `duration` / `resolution` / `aspectRatio`  
- `useCount` / `collectCount`：运营热度  

**要点：模板记录本身未必直接返回完整 Prompt；Prompt 往往在「作品/复刻」链路的 `modelParam` 里。**

### 3.2 创作者分享 / 复刻同款（Agent 广场）

接口：`promptWizard/pageWorkSquare`

每条作品包含：

- 成片 `mediaUrl`、封面、时长  
- `videoType`  
- **`modelParam`**（核心）：

```text
modelParam = {
  prompt,          // 超长「Seedance 2.0 成片生成 Prompt」
  duration,        // 如 15
  resolution,      // 如 720P
  aspectRatio,     // 如 9:16
  urls[],          // 商品参考图 URL（对应文案里的 @图片1）
  language,        // ENGLISH / CHINESE ...
  shortRegion,     // US / CN ...
  modelAction      // 如 MULTIMODAL_TO_VIDEO
}
```

点击「复刻同款」的产品语义（推断，高度可信）：

1. 取出该作品的 `modelParam`（叙事骨架 + 参数）  
2. 要求用户上传**自己的商品图**替换 `urls` / `@图片1`  
3. 可选：改国家/语种/时长  
4. 再次调用多模态视频生成（Seedance 2.0 多模态）  
5. **不要求用户重写整篇导演稿**

---

## 4. 模板 Prompt 的「原理」——它到底写了什么？

从作品 `modelParam.prompt` 可见，沃创并不是短卖点句，而是一份**固定章节的导演说明书**，典型结构：

1. **成片目标**  
   - 内容类型（产品演示 / 痛点解决…）  
   - 投放国家与本地化人设  
   - 口播语种  
   - 视频方向（叙事义务，例如痛点必须含：痛点→介入→解决→反馈）

2. **商品主体（最关键）**  
   - 强制：`全片主商品必须以 @图片1 为准`  
   - 禁止被参考视频/模型幻觉替换颜色形状材质  
   - 产品名称、核心主体、可表达卖点、镜头重点（都从商品图/卖点提炼）

3. **创意执行**  
   - 开场钩子、视觉风格、情绪基调

4. **声音层口播脚本**  
   - 严格控词数/句长/停顿  
   - 「更多卖点交给画面，不要念满」

5. **画面纯净层**  
   - 禁止标题卡、贴纸字、价格牌、二维码等（声音只在声音层）

6. **声音与节奏**  
   - BGM、环境声、口播语气

7. **分镜导演稿（按秒）**  
   - 每段：画面 / 运镜 / 动作 / 产品重点 / 口播承接 / 节奏

8. **结尾记忆点 + 成片边界**  
   - 不编造不可见图中参数、功效、价格等合规边界

这套结构本质上是：

> **营销剧本模板（分镜类型） × 商品槽位（图+卖点） × 本地化槽位（国家/语种）**

开源世界里的类比：

- ComfyUI：固定工作流图 + 可替换 Image/Prompt 节点  
- 短视频脚本库：Hook-Problem-Solution-CTA 骨架  
- IP-Adapter / Reference：用图锁主体  

沃创把这些产品化成了「复刻同款 / 模板复刻」。

---

## 5. 和「随便写一段提示词」的差别

| 维度 | 用户随手写 | 沃创模板/复刻 |
|---|---|---|
| 商品锁定 | 弱，易跑色跑形 | `@图片1` + 多角度图 + 强约束段 |
| 叙事类型 | 混乱 | 枚举类型强制结构（如痛点四段） |
| 口播 | 随意 | 词数/停顿/只进声音层 |
| 本地化 | 常忽略 | 国家人设 + 语种 |
| 参数 | 用户自选 | 模板绑定模型/时长/分辨率 |
| 质量来源 | 单次随机 | 先有验证成片，再换品复用 |

因此：**不是 Seedance 偏心，而是模板把「成功样本」的生成条件固化了。**

---

## 6. 你们项目现状（对照）

你们已有基础：

- Prisma：`Template` / `TemplateCategory`（`config` JSON、`previewVideoUrl`）  
- 创作页：`?template=` 可带入 `scriptSkeleton`  
- 文档/设计里写过「模板系统 MVP」

但相对沃创，目前更接近：

- **轻量骨架**（`scriptSkeleton`）或营销规则引擎  
- **缺少**：  
  - 示范成片 + 商品图成对展示的「精品模板库」  
  - 完整导演 Prompt 槽位体系（成片目标/商品主体/口播/分镜秒表）  
  - 「复刻同款」= 换图重跑的一键工作流  
  - 内容类型枚举与本地化（国家/语种）  
  - 多模态参考图数组进 Seedance（你们曾偏单图）  
  - 运营侧热榜/品类/使用次数  

生成已改为**原文直投**，这对模板路线是好事：模板可以直接存「中文导演稿」，不必再英译损耗。

---

## 7. 建议你们怎么实现（分阶段，仍不编码）

### Phase A — 最小可用「模板复刻」（2～3 周量级）

目标：用户选模板 → 上传自己的商品图 → 一键生成，质量接近「有骨架的沃创」。

1. **数据模型扩展**（可落在现有 `Template.config`）  
   - `videoType`（枚举）  
   - `promptTemplate`（带槽位：`{{productName}}` `{{sellingPoints}}` `{{shotPlan}}` 或整段可替换「商品主体」块）  
   - `demoVideoUrl` / `demoCoverUrl`  
   - `demoProductImages[]`（示范商品图，仅展示）  
   - `defaultParams`：duration / ratio / resolution / model  
   - `region` / `language`（可选）

2. **模板库 UI**  
   - 品类 Tab + 卡片（成片预览 + 标签）  
   - 「使用模板」→ 创作页：预填 Prompt 骨架，强制上传商品图  

3. **生成链路**  
   - 用户商品图 → `imageUrl`（尽快支持多图）  
   - Prompt = 模板导演稿（商品段替换为当前商品描述）  
   - **原文直投** Seedance  

4. **冷启动内容**  
   - 先人工沉淀 20～50 条「验证过的」模板（每类 3～5 条）  
   - 每条必须：示范片 + 示范商品图 + 完整导演稿 + 参数  

### Phase B — 「复刻同款」（社区/作品复用）

1. 生成成功后把 `prompt + params + productImages` 可选公开到「作品广场」  
2. 他人点复刻：复制 Prompt 骨架，清空/替换商品图槽位  
3. 统计 `usageCount`

### Phase C — 沃创级电商专题

1. URL 抽主图（对标 `listProductImagesByUrl`）  
2. 热广告灵感池（可先不做 TikTok 对接，用人工精选）  
3. 详情图 / 抠图 / 替换等图片工具（可后置）  
4. Agent：卖点抽取 → 自动填「商品主体」段 → 再生成  

---

## 8. 模板 Prompt 槽位建议（可直接当规范）

建议统一中文章节（与沃创对齐，便于运营编写）：

```text
【成片目标】类型 / 国家 / 语种 / 视频方向
【商品主体】必须以参考图为准 + 名称 + 卖点 + 镜头重点
【创意执行】钩子 + 视觉风格
【口播脚本】控词数（可选）
【画面纯净】禁贴纸/价签等（按产品策略）
【分镜导演稿】按秒：画面/运镜/动作/产品重点
【成片边界】不编造不可见参数
```

运营写模板时只改「类型默认值 + 分镜节奏」；用户侧只改「商品主体 + 参考图」。

---

## 9. 风险与合规

- 复刻他人成片时：只复用**叙事结构与参数**，不要复用他人品牌/人脸/商标素材。  
- Prompt 边界段（不编造功效/医疗承诺）建议保留。  
- 示范片版权：自有生成或有授权素材。  

---

## 10. 下一步（等你拍板）

若认可本分析，实现顺序建议：

1. 定 Phase A 范围（是否先只做视频模板复刻）  
2. 定 `Template.config` JSON Schema  
3. 先做 10 条内部模板（含完整导演稿）跑通「换图生成」  
4. 再做模板市场页与创作页串联  

**本文档只做分析，未改业务代码。**

---

## 附录：关键前端路由（观察）

- `/wc-agent-creator` — 爆款创作 / 创作者分享 / 复刻同款  
- `/wc-template-replication` — 行业精品热榜（模板复刻）  
- `/wc-video-generator` — 视频创作  
- `/wc-image-generator` — 图片创作  
- `/wc-product-detail-image` — 商品详情图  
- `/wc-multi-image-fusion` / `/wc-object-replacement` / `/wc-smart-matting` — 电商图片工具集  
