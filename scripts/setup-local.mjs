/**
 * 可选：搭建本地 PostgreSQL + 迁移 + 商品种子
 * 日常前端开发不需要跑这个脚本（开发模式用内存）。
 *
 * 用法：node scripts/setup-local.mjs
 */
import { spawn } from "node:child_process";
import { existsSync, writeFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const envPath = resolve(root, ".env");
const envLocalPath = resolve(root, ".env.local");

const DEFAULT_DATABASE_URL =
  "postgresql://ai_video:ai_video@localhost:5432/ai_video";

function run(cmd, args, opts = {}) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(cmd, args, {
      cwd: root,
      stdio: "inherit",
      shell: true,
      ...opts,
    });
    child.on("exit", (code) => {
      if (code === 0) resolvePromise();
      else reject(new Error(`${cmd} ${args.join(" ")} exited ${code}`));
    });
  });
}

function ensureEnv() {
  const target = existsSync(envLocalPath) ? envLocalPath : envPath;
  if (!existsSync(target)) {
    const example = resolve(root, ".env.example");
    let content = existsSync(example)
      ? readFileSync(example, "utf8")
      : `DATABASE_URL="${DEFAULT_DATABASE_URL}"\n`;
    if (!/DATABASE_URL=/.test(content)) {
      content = `DATABASE_URL="${DEFAULT_DATABASE_URL}"\n` + content;
    } else {
      content = content.replace(
        /DATABASE_URL=.*/,
        `DATABASE_URL="${DEFAULT_DATABASE_URL}"`
      );
    }
    writeFileSync(target, content, "utf8");
    console.log(`[setup] 已写入 ${target}`);
    return;
  }
  let content = readFileSync(target, "utf8");
  if (
    !content.includes("DATABASE_URL=") ||
    content.includes("user:password@localhost")
  ) {
    if (content.includes("DATABASE_URL=")) {
      content = content.replace(
        /DATABASE_URL=.*/,
        `DATABASE_URL="${DEFAULT_DATABASE_URL}"`
      );
    } else {
      content = `DATABASE_URL="${DEFAULT_DATABASE_URL}"\n` + content;
    }
    writeFileSync(target, content, "utf8");
    console.log(`[setup] 已更新 ${target} 中的 DATABASE_URL`);
  }
}

async function main() {
  console.log("=== AI Video 本地数据库一键准备（可选）===\n");
  console.log("说明：npm run dev 默认用内存模式，无需本脚本。\n");

  ensureEnv();

  try {
    await run("docker", ["compose", "version"]);
  } catch {
    console.error(
      "[setup] 未检测到 Docker。若只要本地调试前端，直接 npm run dev 即可。"
    );
    process.exit(1);
  }

  console.log("[setup] 启动 postgres / redis ...");
  await run("docker", ["compose", "up", "-d"]);

  console.log("[setup] 等待数据库就绪 ...");
  await new Promise((r) => setTimeout(r, 4000));

  console.log("[setup] prisma migrate deploy ...");
  await run("npx", ["prisma", "migrate", "deploy"]);

  console.log("[setup] prisma generate ...");
  await run("npx", ["prisma", "generate"]);

  console.log("[setup] 同步商品种子 ...");
  await run("npx", ["tsx", "scripts/seed-products.ts"]);

  console.log("\n[setup] 完成。可将 NODE_ENV=production 或去掉开发内存分支后连真实库。");
  console.log("日常开发请继续：npm run dev\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
