// PM2 进程管理配置
module.exports = {
  apps: [
    {
      // Next.js 应用
      name: "ai-video",
      script: "node_modules/.bin/next",
      args: "start",
      cwd: "/var/www/ai-video/ai-video",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
      // 日志
      error_file: "/var/www/ai-video/logs/error.log",
      out_file: "/var/www/ai-video/logs/out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      merge_logs: true,
      // 自动重启
      max_memory_restart: "1G",
      max_restarts: 10,
      restart_delay: 5000,
    },
    {
      // 视频生成 Worker
      name: "ai-video-worker",
      script: "node_modules/.pnpm/tsx@*/node_modules/tsx/dist/cli.mjs",
      args: "worker/video-worker.ts",
      cwd: "/var/www/ai-video/ai-video",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
      },
      error_file: "/var/www/ai-video/logs/worker-error.log",
      out_file: "/var/www/ai-video/logs/worker-out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      merge_logs: true,
      max_memory_restart: "2G",
      max_restarts: 5,
      restart_delay: 10000,
    },
  ],
};
