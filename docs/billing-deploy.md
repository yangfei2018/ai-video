# 计费中心 / 个人中心 · 线上待办任务卡

> **目标读者**：在服务器上协助部署的 AI Agent 或运维。  
> **工作目录**：默认 `/opt/ai-video`（以实际部署目录为准）。  
> **前置**：线上已有 PostgreSQL、Redis；本清单**不需要** Docker、不需要本地库。  
> **原则**：只做本清单内事项；不要改无关配置；密钥只写入 env；执行后按「验收」回报结果。

---

## 0. 给服务器 AI 的一句话任务卡（整段复制）

```text
请阅读并严格按仓库文档 docs/billing-deploy.md 完成本项目「计费中心 + 个人中心」上线待办。
工作目录：/opt/ai-video（若路径不同以实际部署目录为准）。

按顺序做完这些事，每步记录成功/失败：
1) 拉取并确认代码已含计费中心：存在 docs/billing-deploy.md、src/app/(main)/pricing/layout.tsx、src/lib/payment/complete-order.ts、prisma/migrations/20260716120000_user_profile_prefs、prisma/migrations/20260717120000_billing_plans、scripts/seed-products.ts。若无则先 git pull 最新代码。
2) 数据库迁移：在项目根目录执行
   npx prisma migrate deploy
   npx prisma generate
   目标：User 表有 inviteCode、removeAiWatermark、planKey、planExpiresAt；Product 表有 type、planKey、durationDays、bonusCredits。
3) 同步计费商品（幂等，可重复执行）：
   npx tsx scripts/seed-products.ts
   预期日志含「已写入」且数量 ≥ 15（积分包 + 订阅计划）。
4) 环境变量检查（.env / .env.production，以项目实际加载为准）：
   - 必须已有 DATABASE_URL、REDIS_URL（不要改成错误值）
   - 生产环境不要设置 ALLOW_MOCK_PAY=true（禁止线上模拟支付）
   - 若要开通真实支付：确认 WECHAT_PAY_* / ALIPAY_* 已按 docs/payment-integration-guide.md 配置；若暂未开通支付，可只部署功能，购买按钮会失败但不影响其它页面
5) 构建并重启：
   npm run build（或项目惯用包管理器等价命令）
   pm2 startOrReload ecosystem.config.cjs
   确认 ai-video、ai-video-worker、ai-video-image-worker（若有）均为 online
6) 验收：
   - curl -sI 本机 :3000/pricing 应 200
   - curl -sI 本机 :3000/pricing/topup、/pricing/ledger、/pricing/orders 应 200
   - 用 SQL 或 prisma 确认 Product 表 isActive=true 的行数 ≥ 15
   - 登录后右上角积分可点进充值页；个人中心 /dashboard/profile 可打开
完成后报告：git 分支/短 commit、migrate 是否成功、seed 商品数量、pm2 状态、支付配置是否已就绪（只说已配置/未配置，勿回显密钥）、已知问题。

禁止：删除数据库、force push、把密钥写进仓库并 commit、在生产开启 ALLOW_MOCK_PAY、执行 docker compose（线上已有库与 Redis，不要另起容器覆盖端口）。
```

---

## 1. 背景（给人看）

本批代码新增「沃创风格」计费中心与个人账户能力，**线上相对代码多出来的必要步骤只有库表迁移 + 商品种子 + 构建重启**。

| 状态 | 事项 | 说明 |
|------|------|------|
| 待执行 | 部署最新代码 | 含 `/pricing/*`、个人中心、订单/签到 API |
| 待执行 | `prisma migrate deploy` | 用户资料字段 + 商品订阅字段 |
| 待执行 | `tsx scripts/seed-products.ts` | 写入积分包与订阅商品 |
| 待执行 | `build` + `pm2 reload` | 加载新路由 |
| 可选 | 配置微信/支付宝 | 未配则订阅/充值无法真实扣款；页面与流水仍可用 |
| 不需要 | 本地 Docker / setup:local | 仅给无库开发机用，**线上不要跑** |

开发机 `NODE_ENV=development` 会走内存；**生产 `NODE_ENV=production` 一律走 PostgreSQL**，因此迁移与种子对线上是必须的。

---

## 2. 本次迁移内容（便于核对）

### 2.1 `20260716120000_user_profile_prefs`

- `User.inviteCode`（可空，唯一）
- `User.removeAiWatermark`（默认 `false`）

### 2.2 `20260717120000_billing_plans`

- `User.planKey`（默认 `'free'`）
- `User.planExpiresAt`（可空）
- `Product.type`（默认 `'credits'`，另有 `'subscription'`）
- `Product.planKey` / `durationDays` / `bonusCredits`

若 `migrate deploy` 因历史库未用 Prisma migrate 而失败，可手工执行上述 SQL（均含 `IF NOT EXISTS`），再执行：

```bash
npx prisma migrate resolve --applied 20260716120000_user_profile_prefs
npx prisma migrate resolve --applied 20260717120000_billing_plans
npx prisma generate
```

（仅在 migrate 历史表与真实库不一致时使用；优先还是 `migrate deploy`。）

---

## 3. 推荐命令清单（路径按实际改）

```bash
cd /opt/ai-video

# 1. 代码
git pull
# 或按你们现有发布流程取最新包

# 2. 依赖（若 lockfile 有变）
npm ci
# 或 npm install / pnpm install

# 3. 数据库
npx prisma migrate deploy
npx prisma generate

# 4. 商品种子（可重复执行）
npx tsx scripts/seed-products.ts

# 5. 构建与重启
npm run build
pm2 startOrReload ecosystem.config.cjs
pm2 list
```

---

## 4. 环境变量核对

| 变量 | 是否必须 | 说明 |
|------|----------|------|
| `DATABASE_URL` | 必须 | 已有即可，勿改错 |
| `REDIS_URL` | 必须 | Worker 队列用 |
| `NEXTAUTH_SECRET` / `NEXTAUTH_URL` | 必须 | 登录态 |
| `ALLOW_MOCK_PAY` | **生产禁止 true** | 开发模拟支付开关 |
| `WECHAT_PAY_*` / `ALIPAY_*` | 可选 | 真实收款；详见 `docs/payment-integration-guide.md` |
| 支付回调 URL | 可选 | 需指向公网 `https://你的域名/api/orders/callback` |

---

## 5. 功能入口（验收时点）

| 入口 | 路径 |
|------|------|
| 计费中心默认（订阅） | `/pricing` |
| 积分充值 | `/pricing/topup` |
| 积分明细 / 签到 | `/pricing/ledger` |
| 付费记录 | `/pricing/orders` |
| 个人中心 | `/dashboard/profile` |
| 右上角积分徽章 | 跳转 `/pricing/topup` |

---

## 6. 验收 SQL（可选）

```sql
-- 新字段是否存在
SELECT column_name FROM information_schema.columns
WHERE table_name = 'User'
  AND column_name IN ('inviteCode','removeAiWatermark','planKey','planExpiresAt');

SELECT column_name FROM information_schema.columns
WHERE table_name = 'Product'
  AND column_name IN ('type','planKey','durationDays','bonusCredits');

-- 商品数量
SELECT type, COUNT(*) FROM "Product" WHERE "isActive" = true GROUP BY type;
```

预期：`credits` ≥ 6，`subscription` ≥ 9。

---

## 7. 回滚注意

- 商品种子会下架旧商品并写入新目录；**已被订单引用的旧 Product 行不会物理删除**，仅 `isActive=false`。
- 不要用 `prisma migrate reset`（会清空数据）。
- 若只需回退前端，可回滚代码并 `build` + `pm2 reload`；表字段可保留无害。

---

## 8. 完成后回报模板

```text
[计费中心上线]
- 目录：
- commit：
- migrate deploy：成功 / 失败（原因）
- seed-products：成功，商品数=
- build / pm2：
- /pricing 访问：
- 支付商户：已配置 / 未配置
- 问题：
```
