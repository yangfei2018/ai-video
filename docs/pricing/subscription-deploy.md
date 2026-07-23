# 方案 A 订阅定价 · 线上待办任务卡

> **目标读者**：在服务器上协助部署的 AI Agent 或运维。  
> **工作目录**：默认 `/opt/ai-video`（以实际部署目录为准）。  
> **前置**：线上已有 PostgreSQL、Redis、PM2；本清单**不需要** Docker。  
> **原则**：只做本清单内事项；不要改无关配置；密钥不要打印或 commit；执行后按「验收」回报。

---

## 0. 给服务器 AI 的一句话任务卡（整段复制）

```text
请阅读并严格按仓库文档 docs/pricing/subscription-deploy.md 完成本项目「方案 A 订阅定价」上线待办。
工作目录：/opt/ai-video（若路径不同以实际部署目录为准）。

按顺序做完这些事，每步记录成功/失败：

1) 拉取最新代码
   cd /opt/ai-video
   git fetch origin
   git pull --ff-only
   确认当前 commit 含以下文件/内容：
   - src/lib/product-catalog.ts（sub_starter_q 价格 24900、bonusCredits 50；sub_standard_y 价格 319900、bonusCredits 900）
   - src/lib/ai/video-credits.ts（存在）
   - docs/pricing/subscription-deploy.md（本文件）
   若 pull 后仍没有上述内容，停止并向用户报告「远端尚未包含方案 A 代码」，不要瞎改。

2) 安装依赖（若 lockfile 有变）
   优先：pnpm install --frozen-lockfile
   若无 pnpm：npm ci 或 npm install
   不要删除 node_modules 除非 install 失败必须重装。

3) 同步计费商品到数据库（必须）
   确保已加载生产环境 DATABASE_URL（通常来自 .env.production 或 .env，以项目实际为准）。
   执行：
   npx tsx scripts/seed-products.ts
   预期：日志含「已写入」且数量 = 15（6 个积分包 + 9 个订阅计划）。
   说明：脚本会将旧商品 isActive=false，并插入新目录；有订单关联的旧行不会物理删除。不要用 prisma migrate reset。

4) 构建
   pnpm build
   或 npm run build
   必须 TypeScript 检查通过；失败则根据报错修复或回报，不要强行跳过。

5) 重启进程
   pm2 startOrReload ecosystem.config.cjs
   或：pm2 restart ai-video
   （若有 worker）一并重启：ai-video-worker、ai-video-image-worker
   确认相关进程 online。

6) 验收（做完打勾）
   - git log -1 --oneline 记下短 commit
   - 用 SQL 或 npx tsx 确认 Product 中 isActive=true 且 type='subscription' 至少 9 条
   - 核对关键价（单位分）：
       sub 入门季度 price=24900、creditsAmount+bonusCredits=500
       sub 标准包年 price=319900、creditsAmount+bonusCredits=7500
       sub 专业包年 price=749900、creditsAmount+bonusCredits=18000
   - curl -sI 本机服务 :3000/pricing 应为 200（端口以实际为准）
   - 打开 /pricing：月度显示 ¥99/¥299/¥699；季度/包年可见「含赠」；条数按默认成片估算展示

完成后报告：短 commit、seed 是否成功与商品数、关键三档价是否匹配上表、pm2 状态、构建是否成功、已知问题。

禁止：删除数据库、migrate reset、force push、把密钥写入仓库、开启 ALLOW_MOCK_PAY、docker compose 覆盖线上库/Redis、修改无关业务代码。
```

---

## 1. 背景（给人看）

本批将**订阅积分方案 A**写入 `product-catalog.ts`，并更新定价页展示。线上相对代码多出来的必要步骤：

| 状态 | 事项 | 说明 |
|------|------|------|
| 待执行 | `git pull` | 拿到方案 A 目录与定价页 |
| 待执行 | `npx tsx scripts/seed-products.ts` | 把新价写入 `Product` 表 |
| 待执行 | `pnpm build` + `pm2 restart` | 前端展示新文案/动态条数 |
| 不需要 | 新的 prisma migrate | 方案 A 只改商品数据与文案，表结构已有 `bonusCredits` |
| 不需要 | 改 `.env` 密钥 | 除非支付本身未配（与本次无关） |

---

## 2. 方案 A 价格摘要（验收对照）

积分到账 = `creditsAmount + bonusCredits`。默认成片参考：**24 积分/条**（15s·480P·2.0）。

### 月度

| 档位 | 价格 | 积分 | 约默认成片 |
|------|------|------|------------|
| 入门 | ¥99 | 150 | ≈6 |
| 标准 | ¥299 | 550 | ≈22 |
| 专业 | ¥699 | 1300 | ≈54 |

### 季度（约 9 折 + 赠分）

| 档位 | 价格 | 总积分 | 其中赠分 |
|------|------|--------|----------|
| 入门 | ¥249 | 500 | 50 |
| 标准 | ¥799 | 1800 | 150 |
| 专业 | ¥1899 | 4200 | 300 |

### 包年

| 档位 | 价格 | 总积分 | 其中赠分 |
|------|------|--------|----------|
| 入门 | ¥899 | 2200 | 200 |
| 标准 | ¥3199 | 7500 | 900 |
| 专业 | ¥7499 | 18000 | 2400 |

设计说明见：`docs/pricing/subscription-plans.md`。

---

## 3. 推荐命令清单

```bash
cd /opt/ai-video

# 1. 代码
git fetch origin
git pull --ff-only
git log -1 --oneline

# 2. 依赖（按你们惯用包管理器）
pnpm install --frozen-lockfile
# 或：npm ci

# 3. 同步商品（读 DATABASE_URL）
npx tsx scripts/seed-products.ts

# 4. 构建
pnpm build
# 或：npm run build

# 5. 重启
pm2 startOrReload ecosystem.config.cjs
# 或：
# pm2 restart ai-video
# pm2 restart ai-video-worker
# pm2 restart ai-video-image-worker

pm2 status
```

### 可选：用 SQL 抽查（PostgreSQL）

```sql
SELECT name, price, "creditsAmount", "bonusCredits", "planKey", "durationDays", "isActive"
FROM "Product"
WHERE type = 'subscription' AND "isActive" = true
ORDER BY "sortOrder";
```

期望活跃订阅商品 **9** 行；入门季度 `price=24900`；标准包年 `price=319900`；专业包年 `price=749900`。

---

## 4. 种子脚本行为说明（避免误判）

`scripts/seed-products.ts` → `seed-products-data.ts`：

1. 删除「没有任何订单」的旧商品行  
2. 将其余商品 `isActive=false`（保留订单历史关联）  
3. 按 `PRODUCT_CATALOG` `createMany` 插入新商品并 `isActive=true`  

因此：**可重复执行**；已产生过订单的旧价商品会变成未激活，不影响历史订单。  
**禁止** `prisma migrate reset` / 手工 `TRUNCATE Product`。

---

## 5. 常见问题

| 现象 | 处理 |
|------|------|
| pull 后仍无 `video-credits.ts` / 新价 | 远端未推送方案 A，停止并通知用户先推代码 |
| `seed-products` 报 DATABASE_URL | 检查 `.env.production` / `.env` 是否被脚本加载；可在项目根用 `dotenv` 或显式 `export DATABASE_URL=...`（勿把连接串写进聊天） |
| build 类型错误 | 不要改业务乱修；把完整报错回报用户 |
| `/pricing` 仍显示旧价 | 确认 seed 成功且 `isActive=true`；硬刷新浏览器；确认 pm2 重启的是当前目录构建产物 |
| 用了 pnpm 警告 onlyBuiltDependencies | 可忽略，与本次无关 |

---

## 6. 回报模板（完成后粘贴）

```text
【方案 A 订阅定价上线】
- commit: 
- git pull: 成功 / 失败
- seed-products: 成功，写入数量=
- 抽查：入门季= / 标准年= / 专业年= （价格分）
- build: 成功 / 失败
- pm2: ai-video= online/… 
- /pricing: 200 / 其它
- 问题:
```
