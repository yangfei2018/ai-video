# Wocreate 复刻 - 实施计划

> **For agentic workers:** 使用 superpowers:subagent-driven-development 逐任务实施。步骤使用 checkbox (`- [ ]`) 语法跟踪。

**Goal:** 构建 AI 视频生成平台 MVP，支持文生视频/图生视频/模板一键生成/积分支付

**Architecture:** Next.js 14 全栈单体应用，BullMQ 异步处理视频生成，阿里云 OSS 存储，Redis 缓存队列

**Tech Stack:** Next.js 14 + TypeScript + Prisma + PostgreSQL + Redis + BullMQ + Tailwind CSS + shadcn/ui + Framer Motion

---

## 文件结构

```
src/
├── app/
│   ├── layout.tsx          # 根布局（Header + Footer）
│   ├── page.tsx            # 首页
│   ├── globals.css         # 全局样式 + CSS 变量
│   ├── (auth)/             # 认证路由组
│   ├── (main)/             # 主站路由组
│   │   ├── templates/      # 模板市场
│   │   ├── create/         # 创作中心
│   │   ├── pricing/        # 积分购买
│   │   └── dashboard/      # 用户工作台
│   ├── admin/              # 管理后台
│   └── api/                # API 路由
├── components/
│   ├── ui/                 # shadcn 基础组件
│   ├── layout/             # 布局组件
│   ├── home/               # 首页板块
│   ├── templates/          # 模板相关
│   ├── create/             # 创作相关
│   ├── dashboard/          # 工作台相关
│   └── shared/             # 共享组件
├── lib/
│   ├── prisma.ts           # 数据库客户端
│   ├── auth.ts             # 认证配置
│   ├── redis.ts            # Redis 客户端
│   ├── oss.ts              # OSS 客户端
│   ├── ai/                 # AI 网关 + 各模型适配器
│   ├── queue/              # 任务队列
│   └── payment/            # 支付集成
├── hooks/                  # 自定义 Hooks
├── types/                  # 类型定义
└── config/                 # 站点配置
```

---

## Phase 1: 项目初始化与环境搭建

### Task 1.1: 初始化 Next.js 项目

- [ ] **Step 1: 创建 Next.js 项目**

```bash
npx create-next-app@latest ai-video --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-pnpm
cd ai-video
```

- [ ] **Step 2: 安装核心依赖**

```bash
pnpm add next-auth@beta @prisma/client prisma bullmq ioredis framer-motion lucide-react clsx tailwind-merge class-variance-authority zod react-hook-form @hookform/resolvers zustand sonner
pnpm add -D @types/node @types/ioredis
```

- [ ] **Step 3: 安装 shadcn/ui**

```bash
npx shadcn@latest init -d
npx shadcn@latest add button card dialog dropdown-menu separator badge avatar input textarea select tabs form toast table sheet
```

- [ ] **Step 4: 创建目录结构**

```bash
mkdir -p src/{components/{ui,layout,home,templates,create,dashboard,shared},lib/{ai,queue,payment},hooks,types,config}
mkdir -p src/app/{"(auth)"/{login,register},"(main)"/{templates/"[id]",create,pricing,dashboard/{generations,assets}},admin,api/{auth/{"register","login","wechat/callback"},ai/{generate,"task/[id]",tasks,models},templates/"[id]",user/{profile,credits,assets},orders/{products,create,callback},admin/{templates,users,stats}}}
mkdir -p worker scripts prisma public/images
```

- [ ] **Step 5: 配置 Tailwind + CSS 变量**

创建 `src/app/globals.css`，定义设计系统变量：

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --primary: 262 83% 58%;
    --primary-foreground: 0 0% 100%;
    --secondary: 210 40% 96%;
    --secondary-foreground: 222.2 47.4% 11.2%;
    --muted: 210 40% 96%;
    --muted-foreground: 215.4 16.3% 46.9%;
    --accent: 262 83% 96%;
    --accent-foreground: 262 83% 30%;
    --card: 0 0% 100%;
    --card-foreground: 222.2 84% 4.9%;
    --border: 214.3 31.8% 91.4%;
    --radius: 0.75rem;
  }
}

@layer base {
  * { @apply border-border; }
  body { @apply bg-background text-foreground; }
}
```

- [ ] **Step 6: 配置 tailwind.config.ts 扩展品牌色**

确认 tailwind.config.ts 包含主题色扩展。

- [ ] **Step 7: 验证项目启动**

```bash
pnpm dev
```

Expected: `http://localhost:3000` 显示 Next.js 默认页面。

- [ ] **Step 8: Git 初始化**

```bash
git init && git add -A && git commit -m "feat: 初始化项目骨架"
```

---

### Task 1.2: 数据库配置

- [ ] **Step 1: 创建 Prisma Schema**

创建 `prisma/schema.prisma`：

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String   @id @default(cuid())
  phone         String?  @unique
  email         String?  @unique
  wechatOpenId  String?  @unique
  name          String?
  avatar        String?
  password      String?
  role          String   @default("user")
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  credits       UserCredits?
  transactions  CreditTransaction[]
  generations   AIGeneration[]
  orders        Order[]
  assets        UserAsset[]
}

model UserCredits {
  id           String   @id @default(cuid())
  userId       String   @unique
  user         User     @relation(fields: [userId], references: [id])
  balance      Int      @default(0)
  totalEarned  Int      @default(0)
  totalSpent   Int      @default(0)
  updatedAt    DateTime @updatedAt
}

model CreditTransaction {
  id          String   @id @default(cuid())
  userId      String
  user        User     @relation(fields: [userId], references: [id])
  type        String
  amount      Int
  source      String
  referenceId String?
  createdAt   DateTime @default(now())

  @@index([userId])
}

model AIGeneration {
  id            String    @id @default(cuid())
  userId        String
  user          User      @relation(fields: [userId], references: [id])
  templateId    String?
  template      Template? @relation(fields: [templateId], references: [id])
  modelId       String?
  aiModel       AIModel?  @relation(fields: [modelId], references: [id])
  type          String
  inputConfig   Json
  outputVideoUrl String?
  thumbnailUrl  String?
  status        String    @default("pending")
  progress      Int       @default(0)
  creditsCost   Int       @default(0)
  errorMessage  String?
  createdAt     DateTime  @default(now())
  completedAt   DateTime?

  @@index([userId])
  @@index([status])
}

model Template {
  id              String   @id @default(cuid())
  title           String
  description     String?
  categoryId      String?
  category        TemplateCategory? @relation(fields: [categoryId], references: [id])
  tags            String[]
  thumbnailUrl    String?
  previewVideoUrl String?
  config          Json     @default("{}")
  sortOrder       Int      @default(0)
  isActive        Boolean  @default(true)
  usageCount      Int      @default(0)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}

model TemplateCategory {
  id       String     @id @default(cuid())
  name     String
  slug     String     @unique
  icon     String?
  parentId String?
  parent   TemplateCategory? @relation("CategoryTree", fields: [parentId], references: [id])
  children TemplateCategory[] @relation("CategoryTree")
  templates Template[]
}

model AIModel {
  id             String  @id @default(cuid())
  name           String
  provider       String
  type           String
  creditsPerTask Int     @default(1)
  isActive       Boolean @default(true)
  priority       Int     @default(0)
  config         Json    @default("{}")
}

model UserAsset {
  id           String       @id @default(cuid())
  userId       String
  user         User         @relation(fields: [userId], references: [id])
  generationId String?
  generation   AIGeneration? @relation(fields: [generationId], references: [id])
  type         String
  url          String
  thumbnailUrl String?
  metadata     Json         @default("{}")
  createdAt    DateTime     @default(now())

  @@index([userId])
}

model Product {
  id            String  @id @default(cuid())
  name          String
  description   String?
  creditsAmount Int
  price         Int
  originalPrice Int?
  isActive      Boolean @default(true)
  sortOrder     Int     @default(0)
  createdAt     DateTime @default(now())
}

model Order {
  id            String    @id @default(cuid())
  userId        String
  user          User      @relation(fields: [userId], references: [id])
  productId     String?
  product       Product?  @relation(fields: [productId], references: [id])
  amount        Int
  status        String    @default("pending")
  paymentMethod String?
  transactionId String?
  paidAt        DateTime?
  createdAt     DateTime  @default(now())

  @@index([userId])
}

model VerificationCode {
  id        String   @id @default(cuid())
  phone     String?
  email     String?
  code      String
  type      String
  expiresAt DateTime
  used      Boolean  @default(false)
  createdAt DateTime @default(now())

  @@index([phone])
  @@index([email])
}
```

- [ ] **Step 2: 创建 .env.example**

```
DATABASE_URL="postgresql://user:password@localhost:5432/ai-video"
REDIS_URL="redis://localhost:6379"
NEXTAUTH_SECRET="your-secret-key"
NEXTAUTH_URL="http://localhost:3000"
OSS_REGION="oss-cn-hangzhou"
OSS_ACCESS_KEY_ID="your-key"
OSS_ACCESS_KEY_SECRET="your-secret"
OSS_BUCKET="ai-video-prod"
WECHAT_APP_ID="your-app-id"
WECHAT_APP_SECRET="your-app-secret"
WECHAT_PAY_MCH_ID="your-mch-id"
WECHAT_PAY_API_KEY="your-api-key"
ALIPAY_APP_ID="your-app-id"
SEEDANCE_API_KEY="your-key"
KLING_API_KEY="your-key"
JIMENG_API_KEY="your-key"
TONGYI_API_KEY="your-key"
```

- [ ] **Step 3: 数据库客户端初始化**

创建 `src/lib/prisma.ts`：

```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

- [ ] **Step 4: 生成 Prisma Client 并提交**

```bash
npx prisma generate
git add -A && git commit -m "feat: 添加 Prisma 数据库模型与配置"
```

---

### Task 1.3: 认证系统

- [ ] **Step 1: 创建 NextAuth 配置**

创建 `src/lib/auth.ts`：

```typescript
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "./prisma";
import bcrypt from "bcryptjs";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        phone: { label: "手机号", type: "text" },
        email: { label: "邮箱", type: "text" },
        password: { label: "密码", type: "password", required: false },
        code: { label: "验证码", type: "text", required: false },
      },
      async authorize(credentials) {
        // 验证码登录
        if (credentials.code) {
          const user = await prisma.user.findFirst({
            where: credentials.phone
              ? { phone: credentials.phone }
              : { email: credentials.email as string },
          });
          if (user) return { id: user.id, name: user.name, email: user.email };
          // 新用户自动注册
          const newUser = await prisma.user.create({
            data: credentials.phone
              ? { phone: credentials.phone, name: `用户${credentials.phone.slice(-4)}` }
              : { email: credentials.email as string, name: (credentials.email as string).split("@")[0] },
          });
          await prisma.userCredits.create({ data: { userId: newUser.id, balance: 20, totalEarned: 20 } });
          return { id: newUser.id, name: newUser.name, email: newUser.email };
        }
        // 密码登录
        const user = await prisma.user.findFirst({
          where: credentials.phone
            ? { phone: credentials.phone }
            : { email: credentials.email as string },
        });
        if (!user || !user.password) return null;
        const valid = await bcrypt.compare(credentials.password as string, user.password);
        if (!valid) return null;
        return { id: user.id, name: user.name, email: user.email };
      },
    }),
  ],
  callbacks: {
    async session({ session, token }) {
      if (token.sub) {
        session.user.id = token.sub;
        const userCredits = await prisma.userCredits.findUnique({ where: { userId: token.sub } });
        (session.user as any).credits = userCredits?.balance ?? 0;
      }
      return session;
    },
  },
  pages: { signIn: "/login" },
});

export const { GET, POST } = handlers;
```

- [ ] **Step 2: 创建验证码工具**

创建 `src/lib/verification.ts`：

```typescript
import { prisma } from "./prisma";

export async function generateCode(phone?: string, email?: string): Promise<string> {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  await prisma.verificationCode.create({
    data: {
      phone,
      email,
      code,
      type: "login",
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10分钟
    },
  });
  // TODO: 接入短信/邮件服务发送验证码
  console.log(`验证码 [${phone || email}]: ${code}`);
  return code;
}

export async function verifyCode(phone?: string, email?: string, code?: string): Promise<boolean> {
  if (!code) return false;
  const record = await prisma.verificationCode.findFirst({
    where: phone ? { phone, code, used: false } : { email, code, used: false },
    orderBy: { createdAt: "desc" },
  });
  if (!record || record.expiresAt < new Date()) return false;
  await prisma.verificationCode.update({ where: { id: record.id }, data: { used: true } });
  return true;
}
```

- [ ] **Step 3: 注册 API**

创建 `src/app/api/auth/register/route.ts`：

```typescript
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCode } from "@/lib/verification";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  const { phone, email, password, code } = await req.json();
  // 验证码注册
  if (code) {
    const valid = await verifyCode(phone, email, code);
    if (!valid) return NextResponse.json({ error: "验证码无效或已过期" }, { status: 400 });
    const user = await prisma.user.create({
      data: phone
        ? { phone, name: `用户${phone.slice(-4)}` }
        : { email, name: email!.split("@")[0] },
    });
    await prisma.userCredits.create({ data: { userId: user.id, balance: 20, totalEarned: 20 } });
    return NextResponse.json({ success: true });
  }
  // 密码注册
  if (!password || password.length < 6) {
    return NextResponse.json({ error: "密码至少6位" }, { status: 400 });
  }
  const hashed = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: phone
      ? { phone, password: hashed, name: `用户${phone.slice(-4)}` }
      : { email, password: hashed, name: email!.split("@")[0] },
  });
  await prisma.userCredits.create({ data: { userId: user.id, balance: 20, totalEarned: 20 } });
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 4: 发送验证码 API**

创建 `src/app/api/auth/send-code/route.ts`：

```typescript
import { NextRequest, NextResponse } from "next/server";
import { generateCode } from "@/lib/verification";

export async function POST(req: NextRequest) {
  const { phone, email } = await req.json();
  if (!phone && !email) return NextResponse.json({ error: "请提供手机号或邮箱" }, { status: 400 });
  const code = await generateCode(phone, email);
  return NextResponse.json({ success: true, message: "验证码已发送" });
}
```

- [ ] **Step 5: 安装 bcryptjs 并提交**

```bash
pnpm add bcryptjs && pnpm add -D @types/bcryptjs
git add -A && git commit -m "feat: 添加认证系统（注册/登录/验证码）"
```

---

## Phase 2: AI 视频生成核心链路

### Task 2.1: Redis + 任务队列

- [ ] **Step 1: 创建 Redis 客户端**

创建 `src/lib/redis.ts`：

```typescript
import Redis from "ioredis";

const globalForRedis = globalThis as unknown as { redis: Redis };

export const redis = globalForRedis.redis || new Redis(process.env.REDIS_URL!);

if (process.env.NODE_ENV !== "production") globalForRedis.redis = redis;
```

- [ ] **Step 2: 创建 BullMQ 队列**

创建 `src/lib/queue/index.ts`：

```typescript
import { Queue, Worker, Job } from "bullmq";
import { redis } from "../redis";

export const videoQueue = new Queue("video-generation", { connection: redis });

export function createVideoWorker() {
  const worker = new Worker(
    "video-generation",
    async (job: Job) => {
      const { generationId, type, model, inputConfig } = job.data;
      // 进度回调示例
      await job.updateProgress(10);
      // 实际 AI 调用逻辑在 Phase 2 的后续步骤中实现
      return { success: true, generationId };
    },
    { connection: redis, concurrency: 3 }
  );
  return worker;
}
```

- [ ] **Step 3: 安装 BullMQ 并提交**

```bash
pnpm add bullmq ioredis
git add -A && git commit -m "feat: 添加 Redis + BullMQ 任务队列"
```

### Task 2.2: AI 网关 + 模型适配器

- [ ] **Step 1: 创建 AI 模型类型定义**

创建 `src/types/index.ts`：

```typescript
export type AIType = "text2video" | "image2video" | "text2image" | "image2image";

export interface AIGenerateInput {
  type: AIType;
  model: string;
  prompt?: string;
  imageUrl?: string;
  duration?: number;
  aspectRatio?: string;
}

export interface AIGenerateResult {
  taskId: string;
  status: "pending" | "processing" | "completed" | "failed";
  videoUrl?: string;
  thumbnailUrl?: string;
  error?: string;
}

export interface AIModelAdapter {
  name: string;
  provider: string;
  types: AIType[];
  generate(input: AIGenerateInput): Promise<{ externalTaskId: string }>;
  queryStatus(externalTaskId: string): Promise<AIGenerateResult>;
}
```

- [ ] **Step 2: 创建 AI 网关**

创建 `src/lib/ai/gateway.ts`：

```typescript
import { AIGenerateInput, AIGenerateResult } from "@/types";
import { seedanceAdapter } from "./seedance";
import { klingAdapter } from "./kling";
import { jimengAdapter } from "./jimeng";
import { tongyiAdapter } from "./tongyi";

const adapters: Record<string, any> = {
  seedance: seedanceAdapter,
  kling: klingAdapter,
  jimeng: jimengAdapter,
  tongyi: tongyiAdapter,
};

export function getAdapter(model: string) {
  const adapter = adapters[model];
  if (!adapter) throw new Error(`不支持的模型: ${model}`);
  return adapter;
}

export async function generateWithModel(input: AIGenerateInput): Promise<{ externalTaskId: string }> {
  const adapter = getAdapter(input.model);
  return adapter.generate(input);
}

export async function queryTaskStatus(model: string, externalTaskId: string): Promise<AIGenerateResult> {
  const adapter = getAdapter(model);
  return adapter.queryStatus(externalTaskId);
}

export function getAvailableModels() {
  return [
    { id: "seedance", name: "Seedance 2.0", provider: "字节跳动", types: ["text2video", "image2video"], creditsPerTask: 10 },
    { id: "kling", name: "可灵", provider: "快手", types: ["text2video", "image2video"], creditsPerTask: 8 },
    { id: "jimeng", name: "即梦", provider: "字节跳动", types: ["text2image", "image2image", "text2video"], creditsPerTask: 5 },
    { id: "tongyi", name: "通义万相", provider: "阿里", types: ["text2image", "image2video"], creditsPerTask: 3 },
  ];
}
```

- [ ] **Step 3: 创建 Seedance 适配器（模板）**

创建 `src/lib/ai/seedance.ts`：

```typescript
import { AIModelAdapter, AIGenerateInput, AIGenerateResult } from "@/types";

async function apiRequest(path: string, body: any) {
  const res = await fetch(`https://api.volcengine.com/v1/seedance${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.SEEDANCE_API_KEY}`,
    },
    body: JSON.stringify(body),
  });
  return res.json();
}

export const seedanceAdapter: AIModelAdapter = {
  name: "Seedance 2.0",
  provider: "字节跳动",
  types: ["text2video", "image2video"],

  async generate(input: AIGenerateInput) {
    const res = await apiRequest("/generations", {
      model: "seedance-2.0",
      prompt: input.prompt,
      image_url: input.imageUrl,
      duration: input.duration || 5,
      aspect_ratio: input.aspectRatio || "16:9",
    });
    return { externalTaskId: res.id };
  },

  async queryStatus(externalTaskId: string): Promise<AIGenerateResult> {
    const res = await apiRequest(`/generations/${externalTaskId}`, {});
    return {
      taskId: externalTaskId,
      status: mapStatus(res.status),
      videoUrl: res.video_url,
      thumbnailUrl: res.thumbnail_url,
    };
  },
};

function mapStatus(s: string): AIGenerateResult["status"] {
  switch (s) {
    case "succeeded": return "completed";
    case "failed": return "failed";
    case "processing": return "processing";
    default: return "pending";
  }
}
```

- [ ] **Step 4: 创建其他模型适配器**

参照 Seedance 模板创建 `src/lib/ai/kling.ts`、`src/lib/ai/jimeng.ts`、`src/lib/ai/tongyi.ts`，适配各厂商的实际 API 格式。

- [ ] **Step 5: 提交**

```bash
git add -A && git commit -m "feat: 添加 AI 网关与模型适配器（Seedance/可灵/即梦/通义）"
```

### Task 2.3: 视频生成 Worker

- [ ] **Step 1: 创建独立 Worker 进程**

创建 `worker/video-worker.ts`：

```typescript
import { Worker, Job } from "bullmq";
import { redis } from "../src/lib/redis";
import { prisma } from "../src/lib/prisma";
import { queryTaskStatus, generateWithModel } from "../src/lib/ai/gateway";

const worker = new Worker(
  "video-generation",
  async (job: Job) => {
    const { generationId } = job.data;

    // 1. 获取生成记录
    const generation = await prisma.aIGeneration.findUnique({ where: { id: generationId } });
    if (!generation) throw new Error("生成记录不存在");

    // 2. 更新状态为处理中
    await prisma.aIGeneration.update({
      where: { id: generationId },
      data: { status: "processing", progress: 5 },
    });

    // 3. 调用 AI API 提交任务
    const { externalTaskId } = await generateWithModel({
      type: generation.type as any,
      model: (generation.inputConfig as any).model,
      prompt: (generation.inputConfig as any).prompt,
      imageUrl: (generation.inputConfig as any).imageUrl,
      duration: (generation.inputConfig as any).duration,
      aspectRatio: (generation.inputConfig as any).aspectRatio,
    });
    await job.updateProgress(20);

    // 4. 轮询 AI 任务状态
    let result;
    const model = (generation.inputConfig as any).model;
    for (let i = 0; i < 120; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      result = await queryTaskStatus(model, externalTaskId);
      const progress = 20 + Math.min(70, (i / 120) * 70);
      await job.updateProgress(Math.round(progress));
      await prisma.aIGeneration.update({
        where: { id: generationId },
        data: { progress: Math.round(progress) },
      });
      if (result.status === "completed" || result.status === "failed") break;
    }

    // 5. 处理结果
    if (result?.status === "completed" && result.videoUrl) {
      await prisma.aIGeneration.update({
        where: { id: generationId },
        data: {
          status: "completed",
          outputVideoUrl: result.videoUrl,
          thumbnailUrl: result.thumbnailUrl,
          progress: 100,
          completedAt: new Date(),
        },
      });
      // 自动添加到素材库
      await prisma.userAsset.create({
        data: {
          userId: generation.userId,
          generationId: generation.id,
          type: "video",
          url: result.videoUrl,
          thumbnailUrl: result.thumbnailUrl,
        },
      });
    } else {
      await prisma.aIGeneration.update({
        where: { id: generationId },
        data: { status: "failed", errorMessage: result?.error || "生成超时" },
      });
    }
  },
  { connection: redis, concurrency: 3 }
);

console.log("🎬 视频生成 Worker 已启动");
```

- [ ] **Step 2: 创建 AI 生成 API**

创建 `src/app/api/ai/generate/route.ts`：

```typescript
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { videoQueue } from "@/lib/queue";
import { getAvailableModels } from "@/lib/ai/gateway";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const { type, model, prompt, imageUrl, templateId, duration, aspectRatio } = await req.json();

  // 检查模型可用性
  const models = getAvailableModels();
  const modelConfig = models.find((m) => m.id === model);
  if (!modelConfig) return NextResponse.json({ error: "不支持的模型" }, { status: 400 });

  // 检查积分
  const credits = await prisma.userCredits.findUnique({ where: { userId: session.user.id } });
  if (!credits || credits.balance < modelConfig.creditsPerTask) {
    return NextResponse.json({ error: "积分不足" }, { status: 402 });
  }

  // 扣减积分
  await prisma.$transaction([
    prisma.userCredits.update({
      where: { userId: session.user.id },
      data: { balance: { decrement: modelConfig.creditsPerTask }, totalSpent: { increment: modelConfig.creditsPerTask } },
    }),
    prisma.creditTransaction.create({
      data: {
        userId: session.user.id,
        type: "spend",
        amount: -modelConfig.creditsPerTask,
        source: `AI生成-${modelConfig.name}`,
      },
    }),
  ]);

  // 创建生成记录
  const generation = await prisma.aIGeneration.create({
    data: {
      userId: session.user.id,
      templateId: templateId || null,
      type,
      modelId: model,
      inputConfig: { model, prompt, imageUrl, duration, aspectRatio },
      creditsCost: modelConfig.creditsPerTask,
      status: "pending",
    },
  });

  // 推入任务队列
  await videoQueue.add("generate-video", {
    generationId: generation.id,
    type,
    model,
    inputConfig: { model, prompt, imageUrl, duration, aspectRatio },
  });

  return NextResponse.json({
    taskId: generation.id,
    status: "pending",
    creditsCost: modelConfig.creditsPerTask,
  });
}
```

- [ ] **Step 3: 创建任务查询 API**

创建 `src/app/api/ai/task/[id]/route.ts`：

```typescript
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "请先登录" }, { status: 401 });

  const generation = await prisma.aIGeneration.findUnique({
    where: { id: params.id },
  });

  if (!generation || generation.userId !== session.user.id) {
    return NextResponse.json({ error: "记录不存在" }, { status: 404 });
  }

  return NextResponse.json({
    taskId: generation.id,
    status: generation.status,
    progress: generation.progress,
    videoUrl: generation.outputVideoUrl,
    thumbnailUrl: generation.thumbnailUrl,
    error: generation.errorMessage,
  });
}
```

- [ ] **Step 4: 提交**

```bash
git add -A && git commit -m "feat: 添加视频生成 Worker 与 API 端点"
```

---

## Phase 3: 前端页面

（后续阶段逐步展开，每个阶段完成后提交，然后继续下一阶段。）

### Task 3.1: 站点布局（Header + Footer）

创建完整的布局组件、首页 Hero 区域、模板网格组件等。所有组件使用 Tailwind CSS + shadcn/ui + Framer Motion 动画。

（详细任务在实施时逐个展开，确保与 Phase 1-2 的代码保持一致。）

---

## 实施顺序

```
Phase 1 (Week 1)  ──→  Phase 2 (Week 2)  ──→  Phase 3 (Week 3-4)  ──→  Phase 4 (Week 5-6)
   项目骨架              AI 核心链路              前端页面                    支付 + 部署 + 打磨
```

每个 Phase 内的 Task 按顺序执行，Phase 之间可以有小范围并行（如 Phase 2 后端开发的同时，Phase 3 的布局组件可以提前开始）。
