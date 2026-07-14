/**
 * 生成占位 BGM（assets/bgm/default.wav）
 * 纯 Node 合成的柔和环境音垫（C 大调 add9 和弦 + 缓慢呼吸感），无版权问题，可循环。
 * 正式上线前请替换为授权商用 BGM（default.mp3 优先级更高）。
 *
 * 用法: node scripts/gen-placeholder-bgm.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "..", "assets", "bgm", "default.wav");

const SAMPLE_RATE = 22050;
const DURATION = 24; // 秒，尾部与头部平滑衔接可循环
const N = SAMPLE_RATE * DURATION;

// C add9 和弦（C4 E4 G4 D5），加轻微失谐制造温暖感
const VOICES = [
  { freq: 261.63, gain: 0.30, detune: 0.15 },
  { freq: 329.63, gain: 0.24, detune: -0.2 },
  { freq: 392.0, gain: 0.2, detune: 0.1 },
  { freq: 587.33, gain: 0.1, detune: -0.12 },
  { freq: 130.81, gain: 0.22, detune: 0 }, // 低八度根音撑底
];

const samples = new Float64Array(N);
for (const v of VOICES) {
  const w1 = (2 * Math.PI * (v.freq + v.detune)) / SAMPLE_RATE;
  const w2 = (2 * Math.PI * (v.freq - v.detune)) / SAMPLE_RATE;
  // 每个声部独立的缓慢呼吸 LFO（周期 8–14s），整段循环取整数周期
  const lfoCycles = Math.max(2, Math.round(DURATION / (8 + Math.random() * 6)));
  const lfoW = (2 * Math.PI * lfoCycles) / N;
  const phase = Math.random() * 2 * Math.PI;
  for (let i = 0; i < N; i++) {
    const lfo = 0.7 + 0.3 * Math.sin(lfoW * i + phase);
    samples[i] += v.gain * lfo * 0.5 * (Math.sin(w1 * i) + Math.sin(w2 * i));
  }
}

// 循环无缝：首尾 1s 交叉淡化
const fadeN = SAMPLE_RATE;
for (let i = 0; i < fadeN; i++) {
  const t = i / fadeN;
  samples[i] = samples[i] * t + samples[N - fadeN + i] * (1 - t);
}

// 归一化到 -12dBFS，留足混音余量（Worker 侧还会再 volume=0.25）
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(samples[i]));
const norm = peak > 0 ? 0.25 / peak : 1;

const pcm = Buffer.alloc(N * 2);
for (let i = 0; i < N; i++) {
  pcm.writeInt16LE(Math.round(samples[i] * norm * 32767), i * 2);
}

// WAV 头（PCM 16bit mono）
const header = Buffer.alloc(44);
header.write("RIFF", 0);
header.writeUInt32LE(36 + pcm.length, 4);
header.write("WAVE", 8);
header.write("fmt ", 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(1, 22);
header.writeUInt32LE(SAMPLE_RATE, 24);
header.writeUInt32LE(SAMPLE_RATE * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write("data", 36);
header.writeUInt32LE(pcm.length, 40);

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, Buffer.concat([header, pcm]));
console.log(`已生成占位 BGM: ${OUT} (${((44 + pcm.length) / 1024 / 1024).toFixed(1)}MB, ${DURATION}s)`);
console.log("正式上线前请替换为授权商用 BGM（放置 assets/bgm/default.mp3 即优先使用）");
