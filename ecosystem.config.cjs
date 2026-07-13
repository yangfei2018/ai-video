// PM2 进程管理配置
module.exports = {
  apps: [
    {
      // Next.js 应用
      name: "ai-video",
      script: "node_modules/next/dist/bin/next",
      args: "start",
      cwd: "/opt/ai-video",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
      // 日志
      error_file: "/opt/ai-video/logs/error.log",
      out_file: "/opt/ai-video/logs/out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      merge_logs: true,
      // 自动重启
      max_memory_restart: "1G",
      max_restarts: 10,
      restart_delay: 5000,
    },
  ],
};
