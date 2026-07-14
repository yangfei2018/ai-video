# 微信支付 & 支付宝支付 完整闭环对接指南

> 基于项目现有代码架构（Next.js + Prisma + 积分体系），覆盖从商户入驻到线上运维的每一步。

---

## 目录

1. [前置准备：商户入驻与密钥配置](#1-前置准备商户入驻与密钥配置)
2. [环境变量与配置](#2-环境变量与配置)
3. [数据库模型设计](#3-数据库模型设计)
4. [商品管理](#4-商品管理)
5. [下单流程](#5-下单流程)
6. [支付收银台（前端）](#6-支付收银台前端)
7. [微信支付对接详解](#7-微信支付对接详解)
8. [支付宝支付对接详解](#8-支付宝支付对接详解)
9. [支付回调处理](#9-支付回调处理)
10. [主动查单与补偿机制](#10-主动查单与补偿机制)
11. [退款流程](#11-退款流程)
12. [对账与日终 reconciliation](#12-对账与日终-reconciliation)
13. [安全注意事项](#13-安全注意事项)
14. [运维与监控](#14-运维与监控)
15. [附录：时序图](#15-附录时序图)

---

## 1. 前置准备：商户入驻与密钥配置

### 1.1 微信支付商户入驻

| 步骤 | 操作 | 说明 |
|------|------|------|
| 1 | 访问 [pay.weixin.qq.com](https://pay.weixin.qq.com) 注册商户号 | 需企业营业执照、法人身份证、对公账户 |
| 2 | 提交资料 → 微信审核（1-3 个工作日） | 审核通过后获得 **商户号（mchId）** |
| 3 | 登录商户平台 → 账户中心 → API 安全 | 设置 **APIv3 密钥**（32 位随机字符串） |
| 4 | 下载 **商户 API 证书**（apiclient_cert.pem / apiclient_key.pem） | 用于请求签名和回调验签 |
| 5 | 设置 **平台证书** 自动更新 | 微信平台证书 90 天过期，需定时刷新 |
| 6 | 配置 **支付回调域名**（notify_url） | 必须是已备案的公网域名，支持 HTTPS |
| 7 | **JSAPI 支付** 需额外申请：微信公众号/小程序 AppID + Secret | 用于获取用户 openid |

### 1.2 支付宝商户入驻

| 步骤 | 操作 | 说明 |
|------|------|------|
| 1 | 访问 [open.alipay.com](https://open.alipay.com) 注册开发者账号 | 支持企业/个体工商户 |
| 2 | 创建应用 → 绑定功能 → "电脑网站支付" / "手机网站支付" | 审核通过后获得 **APPID** |
| 3 | 生成 **RSA2(SHA256)** 密钥对 → 上传公钥到支付宝 | 支付宝返回 **支付宝公钥** |
| 4 | 配置 **回调地址**（notify_url） | 必须 HTTPS，可加自定义参数 |
| 5 | 签约对应支付产品 | "电脑网站支付" / "手机网站支付" / "当面付" |

### 1.3 关键凭据对照表

| 凭据 | 微信支付 V3 | 支付宝 |
|------|------------|--------|
| 身份标识 | `mchId`（商户号） | `appId`（应用 ID） |
| API 密钥 | `apiV3Key`（32 位） | — |
| 签名私钥 | `apiclient_key.pem` | `privateKey`（RSA2） |
| 验签公钥 | 微信平台证书（自动下载） | `alipayPublicKey` |
| 序列号 | 商户证书序列号 | — |

---

## 2. 环境变量与配置

### 2.1 `.env` 完整配置

```bash
# ========== 微信支付 V3 ==========
WECHAT_PAY_MCH_ID=1600000000                          # 商户号
WECHAT_PAY_API_V3_KEY=32位随机字符串                    # APIv3 密钥
WECHAT_APP_ID=wx0000000000000000                      # 公众号/小程序 AppID（JSAPI必填）
WECHAT_APP_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx      # 公众号/小程序 Secret
# 商户 API 证书（文件路径或 Base64）
WECHAT_PAY_CERT_PATH=/etc/secrets/apiclient_cert.pem
WECHAT_PAY_KEY_PATH=/etc/secrets/apiclient_key.pem
WECHAT_PAY_CERT_SERIAL_NO=证书序列号

# ========== 支付宝 ==========
ALIPAY_APP_ID=2021000000000000                        # 应用 ID
ALIPAY_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----"
ALIPAY_PUBLIC_KEY="-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----"

# ========== 通用 ==========
NEXTAUTH_URL=https://你的域名.com                       # 用于构造回调 URL
```

### 2.2 NEXTAUTH_URL 与回调 URL

回调 URL 自动构造成：`${NEXTAUTH_URL}/api/orders/callback`

**注意：**
- 必须是 **公网可访问的 HTTPS 地址**
- **不要**用 `localhost` 或内网 IP —— 微信/支付宝服务器无法回调
- 开发测试建议用 **ngrok** / **内网穿透** 临时暴露 localhost

---

## 3. 数据库模型设计

项目使用 Prisma ORM，核心模型位于 `prisma/schema.prisma`：

### 3.1 Product（商品）

```prisma
model Product {
  id            String   @id @default(cuid())
  name          String                        // 商品名称
  description   String?                       // 商品描述
  creditsAmount Int                           // 购买获得积分数
  price         Int                           // 价格（单位：分）
  originalPrice Int?                          // 原价（用于展示划线价）
  isActive      Boolean  @default(true)       // 是否上架
  sortOrder     Int      @default(0)          // 排序
  createdAt     DateTime @default(now())
  orders        Order[]
}
```

### 3.2 Order（订单）

```prisma
model Order {
  id            String    @id @default(cuid())
  userId        String                        // 用户 ID
  user          User      @relation(fields: [userId], references: [id])
  productId     String?                       // 商品 ID
  product       Product?  @relation(fields: [productId], references: [id])
  amount        Int                           // 实付金额（单位：分）
  status        String    @default("pending") // pending | paid | completed | failed | refunded
  paymentMethod String?                       // wechat | alipay
  transactionId String?                       // 支付平台交易号
  refundId      String?                       // 退款单号
  refundAmount  Int?                          // 退款金额（分）
  paidAt        DateTime?                     // 支付时间
  expiredAt     DateTime?                     // 订单过期时间
  createdAt     DateTime  @default(now())

  @@index([userId])
  @@index([status])
}
```

### 3.3 UserCredits（用户积分）

```prisma
model UserCredits {
  id          String   @id @default(cuid())
  userId      String   @unique
  balance     Int      @default(0)           // 当前余额
  totalEarned Int      @default(0)           // 累计获取
  totalSpent  Int      @default(0)           // 累计消费
  updatedAt   DateTime @updatedAt
}
```

### 3.4 CreditTransaction（积分流水）

```prisma
model CreditTransaction {
  id          String   @id @default(cuid())
  userId      String
  type        String                         // earn | spend | refund
  amount      Int
  source      String                        // 来源：积分充值 | 视频生成 | 退款
  referenceId String?                       // 关联订单/生成记录 ID
  createdAt   DateTime @default(now())

  @@index([userId])
}
```

### 3.5 PaymentLog（支付日志 — 建议新增）

```prisma
model PaymentLog {
  id          String   @id @default(cuid())
  orderId     String
  type        String                        // create | notify | query | refund
  request     String?                       // 请求内容（JSON）
  response    String?                       // 响应内容（JSON）
  success     Boolean
  errorMsg    String?
  createdAt   DateTime @default(now())

  @@index([orderId])
}
```

---

## 4. 商品管理

### 4.1 数据库初始化（Seed）

通过 `scripts/seed.ts` 预置积分套餐：

```ts
await prisma.product.createMany({
  data: [
    {
      name: "100 积分", description: "适用于单次视频生成",
      creditsAmount: 100, price: 990, originalPrice: 2990,
      sortOrder: 1,
    },
    {
      name: "500 积分", description: "最受欢迎，享 8 折",
      creditsAmount: 500, price: 3990, originalPrice: 14950,
      sortOrder: 2,
    },
    {
      name: "1000 积分", description: "大批量生成首选",
      creditsAmount: 1000, price: 6990, originalPrice: 29900,
      sortOrder: 3,
    },
  ],
});
```

### 4.2 商品列表 API

```
GET /api/orders/products
→ { data: Product[] }
```

前端定价页调用此接口渲染套餐卡片。

---

## 5. 下单流程

### 5.1 接口：POST /api/orders/create

**请求：**
```json
{
  "productId": "clx...",
  "paymentMethod": "wechat"  // "wechat" | "alipay"
}
```

**响应（微信）：**
```json
{
  "orderId": "clx...",
  "amount": 990,
  "creditsAmount": 100,
  "codeUrl": "weixin://wxpay/bizpayurl?pr=xxx"   // 扫码支付二维码
}
```

**响应（支付宝）：**
```json
{
  "orderId": "clx...",
  "amount": 990,
  "creditsAmount": 100,
  "payUrl": "https://openapi.alipay.com/gateway.do?..."  // 跳转支付页面
}
```

### 5.2 后端代码逻辑（现有）

```ts
// src/app/api/orders/create/route.ts
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "请先登录" }, { status: 401 });

  const { productId, paymentMethod } = await req.json();

  // 1. 查商品
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) return NextResponse.json({ error: "商品不存在" }, { status: 400 });

  // 2. 创建订单（状态：pending）
  const order = await prisma.order.create({
    data: {
      userId: session.user.id,
      productId: product.id,
      amount: product.price,
      status: "pending",
      paymentMethod,
      expiredAt: new Date(Date.now() + 30 * 60 * 1000),  // 30 分钟过期
    },
  });

  // 3. 调支付 API 获取支付参数
  //   - 微信：返回 codeUrl（二维码）
  //   - 支付宝：返回 payUrl（跳转链接）
  // ...

  return NextResponse.json({ orderId: order.id, amount: product.price, ... });
}
```

### 5.3 关键补充：下单幂等

如果用户重复提交，不应创建多个订单。建议前端先获取一个 **client-side idempotency key**，或后端按 `(userId, productId, status=pending)` 查重：

```ts
// 防重：查是否已有同一用户同一商品的未支付订单
const existing = await prisma.order.findFirst({
  where: { userId: session.user.id, productId: product.id, status: "pending" },
  orderBy: { createdAt: "desc" },
});
if (existing && Date.now() - existing.createdAt.getTime() < 30 * 60 * 1000) {
  // 复用已有订单，重新生成支付参数
  return returnPaymentParams(existing, paymentMethod);
}
```

---

## 6. 支付收银台（前端）

### 6.1 流程概览

```
定价页 → 选择套餐 → 选择支付方式 → POST /api/orders/create
                                              ↓
                              ┌─ 微信 → 展示二维码 → 扫码支付
                              │
                              └─ 支付宝 → 新窗口跳转支付宝 → 支付完成回调
```

### 6.2 微信支付：扫码模式（已在代码中实现）

前端收到 `codeUrl` 后，将其转为二维码展示：

```tsx
// 使用 qrcode.react 或 qrcode 库
import QRCode from "qrcode.react";

function WechatPayPanel({ codeUrl }: { codeUrl: string }) {
  return (
    <div className="flex flex-col items-center gap-4">
      <QRCode value={codeUrl} size={200} />
      <p>请用微信扫描二维码支付</p>
      <p className="text-sm text-muted-foreground">
        支付完成后将自动跳转
      </p>
    </div>
  );
}
```

### 6.3 微信支付：JSAPI 模式（微信内 H5）

微信内 H5 需要走 JSAPI 支付：

```
1. 前端调微信 JSSDK wx.config() 授权
2. 后端调 createWechatOrder() 获取 prepay_id
3. 前端调 wx.chooseWXPay() 发起支付
```

前端代码（微信 H5 内）：

```ts
// 1. 获取 JS-SDK 签名
const cfgRes = await fetch("/api/wechat/jsapi-config?url=" + encodeURIComponent(location.href));
const cfg = await cfgRes.json();

wx.config({
  appId: cfg.appId,
  timestamp: cfg.timestamp,
  nonceStr: cfg.nonceStr,
  signature: cfg.signature,
  jsApiList: ["chooseWXPay"],
});

// 2. 下单获取支付参数
const orderRes = await fetch("/api/orders/create", {
  method: "POST",
  body: JSON.stringify({ productId, paymentMethod: "wechat", wechatOpenid: openid }),
});
const { payParams } = await orderRes.json();

// 3. 调起微信支付
wx.chooseWXPay({
  appId: payParams.appId,
  timestamp: payParams.timeStamp,
  nonceStr: payParams.nonceStr,
  package: payParams.package,
  signType: payParams.signType,
  paySign: payParams.paySign,
  success: () => { /* 支付成功，轮询确认 */ },
  fail: () => { /* 用户取消 */ },
});
```

### 6.4 支付宝 PC 网站支付（已在代码中实现）

前端跳转支付宝收银台：

```ts
const res = await fetch("/api/orders/create", {
  method: "POST",
  body: JSON.stringify({ productId, paymentMethod: "alipay" }),
});
const { payUrl } = await res.json();

// 新窗口打开支付宝收银台
window.open(payUrl, "_blank");
```

### 6.5 支付结果轮询

用户完成支付后可能不回到你的页面。前端需要 **轮询** 订单状态：

```ts
// 轮询订单状态（每 2 秒，最多 60 次）
async function pollOrderStatus(orderId: string): Promise<string> {
  for (let i = 0; i < 60; i++) {
    const res = await fetch(`/api/orders/status?orderId=${orderId}`);
    const { status } = await res.json();
    if (status === "completed" || status === "paid") return status;
    await new Promise(r => setTimeout(r, 2000));
  }
  throw new Error("支付超时，请查看订单记录");
}
```

**后端需要补充查询接口：**

```
GET /api/orders/status?orderId=xxx
→ { status: "pending" | "paid" | "completed" | "failed" }
```

---

## 7. 微信支付对接详解

> **当前项目使用微信 V2 API（XML + MD5），建议迁移到 V3（JSON + RSA）。以下以 V3 为主。**

### 7.1 Native 支付（扫码支付）— 完整流程

```
步骤1: 后端 POST https://api.mch.weixin.qq.com/v3/pay/transactions/native
        Header: Authorization: WECHATPAY2-SHA256-RSA2048 ...
        Body: {
          "appid": "wx...",
          "mchid": "1600000000",
          "description": "100积分",
          "out_trade_no": "clx-abc123",
          "notify_url": "https://你的域名/api/orders/callback",
          "amount": { "total": 990, "currency": "CNY" }
        }
        → { "code_url": "weixin://wxpay/bizpayurl?pr=xxx" }

步骤2: 前端将 code_url 渲染为二维码，用户扫码支付

步骤3: 微信 POST notify_url → 后端验签 → 确认订单 → 增加积分
```

### 7.2 V3 签名算法（关键实现）

```ts
/**
 * 微信支付 V3 请求签名
 * 参考：https://pay.weixin.qq.com/docs/merchant/development/interface-rules/signature-generation.html
 */
import crypto from "crypto";
import fs from "fs";

function buildAuthorization(
  method: "POST" | "GET",
  url: string,
  body: string,
  mchId: string,
  certSerialNo: string,
  privateKey: string
): string {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonceStr = crypto.randomBytes(16).toString("hex");

  // 1. 构造签名串
  const signMessage = `${method}\n${url}\n${timestamp}\n${nonceStr}\n${body}\n`;

  // 2. 用商户私钥 SHA256WithRSA 签名
  const sign = crypto
    .createSign("RSA-SHA256")
    .update(signMessage)
    .sign(privateKey, "base64");

  // 3. 组装 Authorization 头
  return `WECHATPAY2-SHA256-RSA2048 mchid="${mchId}",nonce_str="${nonceStr}",timestamp="${timestamp}",serial_no="${certSerialNo}",signature="${sign}"`;
}
```

### 7.3 回调验签

```ts
/**
 * 验证微信支付回调
 * 1. 从 HTTP 头获取 Timestamp, Nonce, Signature, Serial
 * 2. 用微信平台公钥验签
 */
function verifyWechatV3Callback(
  timestamp: string,
  nonce: string,
  signature: string,
  body: string,
  platformPublicKey: string
): boolean {
  const message = `${timestamp}\n${nonce}\n${body}\n`;
  return crypto
    .createVerify("RSA-SHA256")
    .update(message)
    .verify(platformPublicKey, signature, "base64");
}
```

**V3 回调响应格式：**
```json
// 验签通过后
{ "code": "SUCCESS", "message": "成功" }
// 验签失败
{ "code": "FAIL", "message": "验签失败" }
```

### 7.4 回调幂等性

微信可能重复发送回调（最多 6 次，间隔 15s/15s/30s/180s/1800s/1800s）。**必须先查订单状态再处理：**

```ts
async function handleWechatCallback(body: any) {
  const orderId = body.out_trade_no;
  const transactionId = body.transaction_id;

  // 幂等：查当前订单状态
  const order = await prisma.order.findUnique({ where: { id: orderId } });

  if (!order) {
    log.warn("回调订单不存在", { orderId });
    return { code: "SUCCESS" };  // 返回成功以免微信重复回调
  }

  if (order.status === "completed") {
    log.info("订单已完成，跳过重复回调", { orderId });
    return { code: "SUCCESS" };
  }

  // 金额校验：回调金额与订单金额必须一致
  if (body.amount.total !== order.amount) {
    log.error("回调金额与订单金额不一致", {
      orderId,
      expected: order.amount,
      actual: body.amount.total,
    });
    return { code: "FAIL", message: "金额不一致" };
  }

  // OK — 执行完成订单
  await completeOrderWithLock(orderId, transactionId);
  return { code: "SUCCESS" };
}
```

---

## 8. 支付宝支付对接详解

### 8.1 电脑网站支付 — 完整流程

```
步骤1: 前端 POST /api/orders/create { productId, paymentMethod: "alipay" }

步骤2: 后端构造请求参数 → RSA2 签名 → 拼接 URL
        https://openapi.alipay.com/gateway.do?app_id=...&method=alipay.trade.page.pay&...

步骤3: 前端 window.open(payUrl, "_blank")
        用户在新窗口内登录支付宝 → 确认付款

步骤4: 支付宝同步跳转 → return_url（用户看到"支付成功"）
        支付宝异步通知 → POST notify_url → 后端验签 → 确认订单 → 增加积分
```

### 8.2 RSA2 签名实现（项目中已有）

```ts
// src/lib/payment/alipay.ts 中的签名逻辑
function generateSign(params: Record<string, string>, privateKey: string): string {
  // 1. 按 key 字母排序
  const sortedKeys = Object.keys(params).sort();
  // 2. 拼接：key1=val1&key2=val2
  const str = sortedKeys.map((k) => `${k}=${params[k]}`).join("&");
  // 3. RSA-SHA256 签名
  const sign = crypto.createSign("RSA-SHA256");
  sign.update(str);
  return sign.sign(privateKey, "base64");
}
```

### 8.3 异步回调验签

```ts
// 支付宝回调验签
function verifyAlipaySign(data: Record<string, string>, publicKey: string): boolean {
  const sign = data.sign;
  const signData = { ...data };
  delete signData.sign;
  delete signData.sign_type;

  const sortedKeys = Object.keys(signData).sort();
  const str = sortedKeys.map((k) => `${k}=${signData[k]}`).join("&");

  const verify = crypto.createVerify("RSA-SHA256");
  verify.update(str);
  return verify.verify(publicKey, sign, "base64");
}
```

### 8.4 同步跳转 return_url

支付宝支付完成后会 302 跳转回你的 `return_url`，并附带参数：

```
https://你的域名/payment/result?out_trade_no=xxx&trade_no=xxx&total_amount=9.90
```

**重要：** `return_url` 仅用于展示支付成功页面，**不应**在此处完成订单（因为参数未经签名验证，可能被伪造）。订单完成依赖异步 `notify_url`。

前端 `return_url` 页面的处理：

```tsx
// app/payment/result/page.tsx
"use client";
export default function PaymentResultPage() {
  const params = useSearchParams();
  const outTradeNo = params.get("out_trade_no");

  useEffect(() => {
    // 轮询后端确认订单状态
    pollOrderStatus(outTradeNo!).then(status => {
      if (status === "completed") {
        // 跳转到仪表盘
        router.push("/dashboard/credits");
      }
    });
  }, [outTradeNo]);
}
```

### 8.5 支付宝手机网站支付

与电脑网站支付的区别仅在于 `method`：

| 支付场景 | method | product_code |
|---------|--------|-------------|
| PC 网页 | `alipay.trade.page.pay` | `FAST_INSTANT_TRADE_PAY` |
| 手机网页 | `alipay.trade.wap.pay` | `QUICK_WAP_WAY` |
| App 内 | `alipay.trade.app.pay` | `QUICK_MSECURITY_PAY` |

---

## 9. 支付回调处理

### 9.1 统一回调入口（项目已有）

```
POST /api/orders/callback
Content-Type: application/xml (微信) / application/x-www-form-urlencoded (支付宝)
```

后端通过请求体格式判断来源：

```ts
export async function POST(req: NextRequest) {
  const body = await req.text();

  if (body.startsWith("<xml>")) {
    return handleWechatCallback(body);   // 微信
  } else {
    return handleAlipayCallback(body);   // 支付宝
  }
}
```

### 9.2 完成订单（核心闭环）

```ts
/**
 * 完成订单并增加积分 — 核心闭环
 *
 * 必须用数据库事务保证原子性：
 * 1. 更新订单状态 → completed
 * 2. 增加用户积分余额
 * 3. 记录积分流水
 */
async function completeOrder(orderId: string, transactionId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { product: true },
  });

  // 幂等：已完成则跳过
  if (!order || order.status === "completed") return;

  // 金额校验
  if (!order.product) throw new Error("订单无关联商品");

  // 原子事务：订单 + 积分 + 流水
  await prisma.$transaction([
    // 1. 更新订单
    prisma.order.update({
      where: { id: orderId },
      data: {
        status: "completed",
        transactionId,
        paidAt: new Date(),
      },
    }),

    // 2. 积分增加（upsert 防止用户未初始化积分账户）
    prisma.userCredits.upsert({
      where: { userId: order.userId },
      create: {
        userId: order.userId,
        balance: order.product.creditsAmount,
        totalEarned: order.product.creditsAmount,
      },
      update: {
        balance: { increment: order.product.creditsAmount },
        totalEarned: { increment: order.product.creditsAmount },
      },
    }),

    // 3. 积分流水
    prisma.creditTransaction.create({
      data: {
        userId: order.userId,
        type: "earn",
        amount: order.product.creditsAmount,
        source: "积分充值",
        referenceId: orderId,
      },
    }),
  ]);
}
```

### 9.3 回调失败的兜底

如果回调处理失败（数据库挂了、代码 bug 等），微信/支付宝会按固定频率重试：

| 平台 | 重试策略 |
|------|---------|
| 微信支付 | 最多 6 次，间隔：15s / 15s / 30s / 180s / 1800s / 1800s |
| 支付宝 | 4 次，间隔：4m / 10m / 10m / 1h |

**应对策略：**
1. 回调入口做好 try-catch，避免未捕获异常导致 500
2. 5xx 响应会触发重试；如果确实处理不了，记录日志后返回 200/Success（标记为待人工处理）
3. 配合主动查单做兜底（见第 10 节）

---

## 10. 主动查单与补偿机制

### 10.1 为什么需要主动查单

回调可能因为网络原因丢失（你的服务器挂了、微信/支付宝回调超时等）。**主动查单**是最终兜底。

### 10.2 查询订单 API

**微信 V3 查询：**
```
GET https://api.mch.weixin.qq.com/v3/pay/transactions/out-trade-no/{out_trade_no}?mchid={mchId}
```

**支付宝查询：**
```
GET https://openapi.alipay.com/gateway.do?method=alipay.trade.query&...
```

### 10.3 定时补偿任务

```ts
/**
 * 定时任务：扫描超过 N 分钟的 pending 订单，主动查询支付状态
 * 建议用 node-cron 或 pm2 cron 每 5 分钟执行一次
 */
async function compensatePendingOrders() {
  const pendingOrders = await prisma.order.findMany({
    where: {
      status: "pending",
      createdAt: {
        // 超过 5 分钟但未超过 1 小时的订单
        gte: new Date(Date.now() - 60 * 60 * 1000),
        lt: new Date(Date.now() - 5 * 60 * 1000),
      },
    },
    take: 50,
  });

  for (const order of pendingOrders) {
    try {
      let paid: boolean = false;
      let transactionId: string | undefined;

      if (order.paymentMethod === "wechat") {
        const result = await queryWechatOrder(order.id);
        paid = result.trade_state === "SUCCESS";
        transactionId = result.transaction_id;
      } else if (order.paymentMethod === "alipay") {
        const result = await queryAlipayOrder(order.id);
        paid = result.trade_status === "TRADE_SUCCESS";
        transactionId = result.trade_no;
      }

      if (paid && transactionId) {
        await completeOrder(order.id, transactionId);
        log.info("补偿完成订单", { orderId: order.id });
      }
    } catch (e) {
      log.error("补偿查询失败", { orderId: order.id, error: e });
    }
  }
}
```

### 10.4 超时关闭订单

超过 30 分钟的 pending 订单应关闭：

```ts
async function closeExpiredOrders() {
  const expired = await prisma.order.updateMany({
    where: {
      status: "pending",
      createdAt: { lt: new Date(Date.now() - 30 * 60 * 1000) },
    },
    data: { status: "failed" },
  });
  log.info("关闭过期订单", { count: expired.count });
}
```

---

## 11. 退款流程

### 11.1 退款场景

- 用户申请退款（人工审核后执行）
- 视频生成失败，系统自动退积分
- 支付回调异常需要原路退回

### 11.2 退款操作

```ts
/**
 * 退款（管理后台调用）
 * @param orderId 订单号
 * @param amount 退款金额（分），不传则全额退
 */
async function refundOrder(orderId: string, amount?: number) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { product: true },
  });

  if (!order) throw new Error("订单不存在");
  if (order.status !== "completed") throw new Error("订单未支付");

  const refundAmount = amount || order.amount;
  if (refundAmount > order.amount) throw new Error("退款金额超过订单金额");

  const refundId = `RF${orderId}`;

  // 调支付平台退款 API
  if (order.paymentMethod === "wechat") {
    await wechatRefund({
      transactionId: order.transactionId!,
      outRefundNo: refundId,
      total: order.amount,
      refund: refundAmount,
    });
  } else if (order.paymentMethod === "alipay") {
    await alipayRefund({
      tradeNo: order.transactionId!,
      outRequestNo: refundId,
      refundAmount: refundAmount,
    });
  }

  // 原子操作：订单 + 积分扣回 + 流水
  await prisma.$transaction([
    prisma.order.update({
      where: { id: orderId },
      data: {
        status: "refunded",
        refundId,
        refundAmount,
      },
    }),
    prisma.userCredits.update({
      where: { userId: order.userId },
      data: {
        balance: { decrement: order.product!.creditsAmount },
      },
    }),
    prisma.creditTransaction.create({
      data: {
        userId: order.userId,
        type: "refund",
        amount: order.product!.creditsAmount,
        source: "退款扣回",
        referenceId: orderId,
      },
    }),
  ]);
}
```

### 11.3 退款幂等

退款接口通过 `outRefundNo` / `outRequestNo` 保证幂等 —— 同一个退款单号多次调用，平台返回第一次的结果。

---

## 12. 对账与日终 Reconciliation

### 12.1 下载对账单

**微信：**
```
GET https://api.mch.weixin.qq.com/v3/bill/tradebill?bill_date=2026-07-14&bill_type=ALL
→ 返回 CSV 下载链接
```

**支付宝：**
```
GET https://openapi.alipay.com/gateway.do?method=alipay.data.dataservice.bill.downloadurl.query
→ 返回账单下载 URL
```

### 12.2 对账逻辑

```
1. 每日凌晨下载前一日对账单（CSV）
2. 解析 CSV，提取所有 "支付成功" 交易
3. 与本地 Order 表对比：
   - 对账单有、本地无 → 异常（需要查 API 确认是否真的有这笔支付）
   - 本地有、对账单无 → 可能回调丢失，需主动查单确认
   - 金额不一致 → 异常告警
4. 生成对账报告，异常项发邮件/飞书/钉钉通知
```

---

## 13. 安全注意事项

### 13.1 密钥管理

| 事项 | 规范 |
|------|------|
| 密钥存储 | 所有密钥放 `.env`（不提交 git），生产环境用环境变量注入或 Secret Manager |
| 私钥保护 | 微信商户证书 `.pem` 文件权限 600，不提交 git |
| `.env` 脱敏 | `.env.example` 只放占位符，不放真实密钥 |
| 证书轮换 | 微信平台证书 90 天过期，必须定时刷新 |
| 日志脱敏 | 不打印 API Key、签名、私钥到日志 |

### 13.2 支付安全

| 事项 | 做法 |
|------|------|
| **回调验签** | 必须验证签名，不可信回调内容 |
| **金额校验** | 回调中的金额必须与订单金额一致 |
| **订单幂等** | 同一订单不能完成两次 |
| **HTTPS** | 所有回调 URL 必须 HTTPS |
| **CSRF** | 下单接口需验证登录态（项目已做） |
| **金额单位** | 微信用"分"、支付宝用"元"，对接时必须统一 |
| **前端不可信** | 支付状态以前端展示为辅，以后端/数据库为准 |

### 13.3 回调 URL 安全

```
❌ http://192.168.1.1:3000/api/orders/callback
✅ https://你的域名.com/api/orders/callback
```

微信/支付宝只回调 HTTPS 地址，且域名必须通过 ICP 备案。

---

## 14. 运维与监控

### 14.1 监控指标

| 指标 | 告警阈值 | 做法 |
|------|---------|------|
| 下单成功率 | < 95% | 监控 `/api/orders/create` 的 5xx 比例 |
| 回调处理成功率 | < 99% | 监控 `/api/orders/callback` 的 5xx 比例 |
| pending 订单堆积 | > 50 笔 | 补偿任务扫描 + 告警 |
| 对账差异 | > 0 | 日终对账发现差异立即通知 |

### 14.2 日志规范

每条支付操作都应记录：

```
[payment] 下单 | orderId=xxx | method=wechat | amount=990 | userId=xxx
[payment] 回调 | orderId=xxx | platform=alipay | tradeNo=xxx | sign_ok=true
[payment] 完成 | orderId=xxx | userId=xxx | credits=100 | duration=23s
[payment] 退款 | orderId=xxx | refundAmount=990 | operator=admin
```

### 14.3 手动运维工具

建议在管理后台或脚本中实现：

```bash
# 查单
curl "https://你的域名/api/admin/orders/clx..." -H "Authorization: ..."
→ { status, transactionId, paidAt, product }

# 手动补单（回调丢失时）
curl -X POST "https://你的域名/api/admin/orders/clx.../complete" -H "Authorization: ..."

# 手动退款
curl -X POST "https://你的域名/api/admin/orders/clx.../refund" \
  -H "Authorization: ..." \
  -d '{"amount": 990}'
```

---

## 15. 附录：时序图

### 15.1 支付闭环全流程

```
用户          前端          后端           微信/支付宝        数据库
 │             │             │                │               │
 │  选择套餐   │             │                │               │
 ├────────────>│             │                │               │
 │             │  POST /orders/create          │               │
 │             ├────────────>│                │               │
 │             │             │  create order  │               │
 │             │             ├───────────────────────────────>│
 │             │             │  UnifiedOrder  │               │
 │             │             ├───────────────>│               │
 │             │             │<─ codeUrl ─────┤               │
 │             │<─ codeUrl ──┤                │               │
 │             │             │                │               │
 │  扫码支付   │             │                │               │
 ├───────────(微信/支付宝)─────────────────────>│               │
 │             │             │                │               │
 │             │             │  POST /orders/callback        │
 │             │             │<───────────────┤               │
 │             │             │  验签/金额校验  │               │
 │             │             ├──── completeOrder ────────────>│
 │             │             │  (订单→completed               │
 │             │             │   积分+100                     │
 │             │             │   流水记录)                    │
 │             │             │                │               │
 │   轮询/WebSocket 通知      │                │               │
 │<────────────┤             │                │               │
 │  显示"支付成功"            │                │               │
```

### 15.2 异常补偿流程

```
定时任务        后端           微信/支付宝        数据库
 │               │                │               │
 │  每5分钟      │                │               │
 ├──────────────>│                │               │
 │               │  扫描 pending 订单             │
 │               ├───────────────+───────────────>│
 │               │<─ [order1, order2, ...] ──────┤
 │               │                │               │
 │               │  QueryOrder    │               │
 │               ├───────────────>│               │
 │               │<─ SUCCESS ─────┤               │
 │               │                │               │
 │               │  completeOrder │               │
 │               ├────────────────+───────────────>│
 │               │  记录补偿成功   │               │
```

---

## 补充：支付宝手机网站支付与电脑网站支付的差异

| 差异点 | 电脑网站 | 手机网站 |
|-------|---------|---------|
| API method | `alipay.trade.page.pay` | `alipay.trade.wap.pay` |
| 用户界面 | 新窗口打开支付宝收银台 | 支付宝 H5 页面 |
| quit_url | 不需要 | **必填**：支付中途退出时跳回 |
| 适用场景 | PC 浏览器 | 手机浏览器 |

---

> **这份文档覆盖了从零到一的完整支付闭环。实际对接时请务必先在微信/支付宝的沙箱环境中完成全部测试，再切换到生产环境。**
