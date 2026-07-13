// PM2 进程管理配置
module.exports = {
  apps: [
    {
      name: "ai-video",
      script: "node_modules/next/dist/bin/next",
      args: "start",
      cwd: "/opt/ai-video",
      instances: 1,
      exec_mode: "fork",
      env: { NODE_ENV: "production", PORT: 3000 },
      error_file: "/opt/ai-video/logs/error.log",
      out_file: "/opt/ai-video/logs/out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      merge_logs: true,
      max_memory_restart: "1G",
    },
    {
      name: "ai-video-worker",
      script: "worker/video-worker.mjs",
      cwd: "/opt/ai-video",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        SEEDANCE_API_KEY: "c97a8dc4-10a6-4a3c-9002-6095fc026331",
        REDIS_URL: "redis://localhost:6379",
        DATABASE_URL: "postgresql://ai_video:ai_video_2024@localhost:5432/ai_video",
      },
      error_file: "/opt/ai-video/logs/worker-error.log",
      out_file: "/opt/ai-video/logs/worker-out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      merge_logs: true,
      max_memory_restart: "2G",
    },
  ],
};
