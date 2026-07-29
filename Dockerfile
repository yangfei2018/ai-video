# AI Video Studio — 全栈 Docker 镜像
# 构建: docker compose build
# 启动: docker compose up -d

FROM node:22-alpine AS base
RUN apk add --no-cache openssl libc6-compat \
  && corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /app

# --- 依赖层（利用 Docker 缓存）---
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# --- 源码 + 构建 ---
COPY prisma ./prisma
COPY src ./src
COPY worker ./worker
COPY shared ./shared
COPY scripts ./scripts
COPY public ./public
COPY tsconfig.json next.config.ts postcss.config.mjs ./

# Prisma 客户端
RUN npx prisma generate

# Next.js 生产构建
RUN pnpm build

# --- 入口脚本（去掉 Windows CRLF，避免 Alpine 报 no such file）---
COPY scripts/docker-entrypoint.sh /entrypoint.sh
RUN sed -i 's/\r$//' /entrypoint.sh && chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]
CMD ["next-start"]
