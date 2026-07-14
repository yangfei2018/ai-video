import crypto from "crypto";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

export interface UploadResult {
  url: string;
  key: string;
  storage: "oss" | "local";
}

function isOssConfigured(): boolean {
  return Boolean(
    process.env.OSS_ACCESS_KEY_ID &&
      process.env.OSS_ACCESS_KEY_SECRET &&
      process.env.OSS_BUCKET &&
      process.env.OSS_ACCESS_KEY_ID !== "your-key"
  );
}

function publicBaseUrl(): string {
  return (process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
}

function extFromMime(mime: string): string {
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("gif")) return "gif";
  return "jpg";
}

async function uploadLocal(buffer: Buffer, mime: string, folder: string): Promise<UploadResult> {
  const ext = extFromMime(mime);
  const filename = `${randomUUID()}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads", folder);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, filename), buffer);
  const key = `uploads/${folder}/${filename}`;
  return {
    key,
    url: `${publicBaseUrl()}/${key}`,
    storage: "local",
  };
}

/** 阿里云 OSS PutObject（RFC 签名，无第三方 SDK） */
async function uploadOss(buffer: Buffer, mime: string, folder: string): Promise<UploadResult> {
  const region = process.env.OSS_REGION || "oss-cn-hangzhou";
  const bucket = process.env.OSS_BUCKET!;
  const accessKeyId = process.env.OSS_ACCESS_KEY_ID!;
  const accessKeySecret = process.env.OSS_ACCESS_KEY_SECRET!;
  const ext = extFromMime(mime);
  const key = `${folder}/${randomUUID()}.${ext}`;
  const host = `${bucket}.${region}.aliyuncs.com`;
  const date = new Date().toUTCString();
  const contentType = mime || "application/octet-stream";

  const canonical = `PUT\n\n${contentType}\n${date}\n/${bucket}/${key}`;
  const signature = crypto.createHmac("sha1", accessKeySecret).update(canonical).digest("base64");

  const res = await fetch(`https://${host}/${key}`, {
    method: "PUT",
    headers: {
      Date: date,
      "Content-Type": contentType,
      Authorization: `OSS ${accessKeyId}:${signature}`,
    },
    body: buffer,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`OSS 上传失败: ${res.status} ${text.slice(0, 200)}`);
  }

  const customDomain = process.env.OSS_CDN_DOMAIN?.replace(/\/$/, "");
  const url = customDomain ? `${customDomain}/${key}` : `https://${host}/${key}`;
  return { url, key, storage: "oss" };
}

/** 上传图片：已配置 OSS 则上传公网桶，否则落盘 public/uploads */
export async function uploadImageBuffer(
  buffer: Buffer,
  mime: string,
  folder = "products"
): Promise<UploadResult> {
  if (isOssConfigured()) {
    return uploadOss(buffer, mime, folder);
  }
  return uploadLocal(buffer, mime, folder);
}

export function assertPublicImageUrl(url: string): void {
  if (!url || typeof url !== "string") {
    throw new Error("缺少图片地址");
  }
  if (url.startsWith("data:")) {
    throw new Error("请先上传商品图获取公网 URL，不支持 data URL");
  }
  if (!/^https?:\/\//i.test(url)) {
    throw new Error("图片地址必须是 http(s) 公网可访问链接");
  }
}
