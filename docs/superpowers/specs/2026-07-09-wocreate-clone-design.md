# Wocreate 复刻 - 技术设计文档

> 日期: 2026-07-09 | 状态: 已确认 | 方案: A（极速 MVP）

## 一、项目概述

复刻 wocreate.ai 的 AI 视频生成平台 MVP 版本。独立开发者 + Next.js 全栈 + 国内 AI API + 4-6 周上线。

## 二、技术栈

| 层级 | 选型 |
|------|------|
| 框架 | Next.js 14 (App Router) + TypeScript |
| 数据库 | PostgreSQL + Prisma |
| 缓存/队列 | Redis + BullMQ |
| 对象存储 | 阿里云 OSS |
| 认证 | NextAuth.js (微信/手机号/邮箱) |
| UI | Tailwind CSS + shadcn/ui |
| 动画 | Framer Motion |
| 支付 | 微信支付 + 支付宝 |
| AI API | Seedance / 可灵 / 即梦 / 通义万相 |

## 三、MVP 功能范围

### 必做
- 用户系统（手机号/邮箱/微信登录、积分体系）
- AI 视频生成（文生视频、图生视频、多模型切换）
- 模板系统（50 个精选模板、分类筛选、一键套用）
- 积分与支付（注册送积分、微信支付买积分）
- 用户工作台（生成记录、素材管理）
- 简易管理后台

### 不做（第二期）
- 数字人/唇形同步
- URL 商品分析
- 爆款视频复制
- 视频裂变
- 多语言配音
- AI 智能体

## 四、数据模型

12 张核心表：User、UserCredits、CreditTransaction、Template、TemplateCategory、AIGeneration、UserAsset、Product、Order、AIModel、SystemConfig、VerificationCode

详见 API 路由设计和前端路由设计（上方对话）。

## 五、开发里程碑

| 周次 | 内容 |
|------|------|
| 第 1 周 | 项目骨架 + 用户系统 |
| 第 2 周 | AI 生成核心链路 |
| 第 3 周 | 模板系统 |
| 第 4 周 | 支付 + 前端页面 |
| 第 5 周 | 管理后台 + 打磨 |
| 第 6 周 | 部署上线 + 测试 |
