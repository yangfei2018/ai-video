import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { auth } from "@/lib/auth";
import { uploadImageBuffer } from "@/lib/oss";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
/** 短边低于此值直接拒绝：I2V 主体一致性会明显劣化 */
const MIN_SIDE = 300;
/** 长边超过此值等比缩放：避免超大图拖慢生成 */
const MAX_SIDE = 4096;
/** 建议短边 ≥ 1024，低于时提示但不阻断 */
const RECOMMENDED_SIDE = 1024;

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const form = await req.formData();
    const file = form.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "请选择图片文件" }, { status: 400 });
    }

    if (!ALLOWED.has(file.type)) {
      return NextResponse.json({ error: "仅支持 JPG/PNG/WebP/GIF" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "图片最大 10MB" }, { status: 400 });
    }

    let buffer = Buffer.from(await file.arrayBuffer());
    let mime = file.type;
    let width = 0;
    let height = 0;

    // GIF 保持原样（动图重编码代价高），静态图做尺寸校验与等比缩放
    if (file.type !== "image/gif") {
      const meta = await sharp(buffer).metadata();
      width = meta.width || 0;
      height = meta.height || 0;

      if (!width || !height) {
        return NextResponse.json({ error: "无法解析图片，请更换文件" }, { status: 400 });
      }
      if (Math.min(width, height) < MIN_SIDE) {
        return NextResponse.json(
          { error: `图片过小（${width}x${height}），短边需 ≥ ${MIN_SIDE}px，建议 ≥ ${RECOMMENDED_SIDE}px` },
          { status: 400 }
        );
      }

      if (Math.max(width, height) > MAX_SIDE) {
        const resized = await sharp(buffer)
          .resize(MAX_SIDE, MAX_SIDE, { fit: "inside", withoutEnlargement: true })
          .jpeg({ quality: 92 })
          .toBuffer();
        buffer = Buffer.from(resized);
        mime = "image/jpeg";
        const newMeta = await sharp(buffer).metadata();
        width = newMeta.width || width;
        height = newMeta.height || height;
      }
    }

    const result = await uploadImageBuffer(buffer, mime, "products");

    const tips = [
      "主体居中、背景简洁（白底最佳）",
      "避免多商品同框、强水印遮挡",
    ];
    if (width && Math.min(width, height) < RECOMMENDED_SIDE) {
      tips.unshift(`当前图片 ${width}x${height}，短边建议 ≥ ${RECOMMENDED_SIDE}px，清晰度更高`);
    }

    return NextResponse.json({
      url: result.url,
      key: result.key,
      storage: result.storage,
      width,
      height,
      tips,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "上传失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
