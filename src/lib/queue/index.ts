import { Queue, Worker, Job } from "bullmq";
import Redis from "ioredis";

const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379", { maxRetriesPerRequest: null });

const defaultJobOptions = {
  attempts: 3,
  backoff: { type: "exponential" as const, delay: 5000 },
  removeOnComplete: 100,
  removeOnFail: 50,
};

export const videoQueue = new Queue("video-generation", {
  connection: redis as any,
  defaultJobOptions,
});

export const imageQueue = new Queue("image-generation", {
  connection: redis as any,
  defaultJobOptions,
});

export function createVideoWorker(processor: (job: Job) => Promise<any>) {
  const worker = new Worker("video-generation", processor, {
    connection: redis as any,
    concurrency: 3,
    limiter: { max: 10, duration: 1000 },
  });

  worker.on("completed", (job) => {
    console.log(`[Worker] 任务完成: ${job.id}`);
  });

  worker.on("failed", (job, err) => {
    console.error(`[Worker] 任务失败: ${job?.id}`, err);
  });

  return worker;
}

export function createImageWorker(processor: (job: Job) => Promise<any>) {
  const worker = new Worker("image-generation", processor, {
    connection: redis as any,
    concurrency: 2,
    limiter: { max: 10, duration: 1000 },
  });

  worker.on("completed", (job) => {
    console.log(`[ImageWorker] 任务完成: ${job.id}`);
  });

  worker.on("failed", (job, err) => {
    console.error(`[ImageWorker] 任务失败: ${job?.id}`, err);
  });

  return worker;
}
