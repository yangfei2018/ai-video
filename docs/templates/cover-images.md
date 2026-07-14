# 模板封面图运维指南

> **场景**：服务器在墙内无法访问 Unsplash/Pexels，需要在本地（有 VPN）用 AI 搜图，
> 然后通过 CLI 或 SQL 脚本将封面 URL 写入线上数据库。

---

## 0. 给本地 AI 的任务卡

```
你在用户本地电脑上，可以通过 VPN 访问 Unsplash / Pexels 等图库。

请为以下 12 个电商视频模板各找一张封面图，要求：
1. 竖版（9:16），高清（至少 600×800）
2. 与模板品类匹配，看起来真实、专业
3. 优先 Unsplash（images.unsplash.com），备选 Pexels（images.pexels.com）
4. 图片 URL 必须公网可访问（线上服务器需要能加载）

对每个模板，记录：
- 模板 ID
- 模板标题
- 封面图片的完整 HTTPS URL

完成后，输出两种格式：

【格式A — CLI 命令清单】（如果本地能连线上 DB，直接执行）
npx tsx scripts/templates-cli.ts set-cover --id <ID> --url "<URL>"

【格式B — SQL 脚本】（如果不能连线上 DB，复制到服务器执行）
UPDATE "Template" SET "thumbnailUrl" = '<URL>', "updatedAt" = NOW() WHERE id = '<ID>';

用户会把 SQL 脚本拿到服务器上执行。
```

---

## 1. 模板清单（共 12 个）

### 服饰时尚 (fashion)

| # | ID | 标题 | 建议搜索词 (Unsplash/Pexels) |
|---|-----|------|---------------------------|
| 1 | `cmrkgessr0009qrytc3jcdgxh` | 夏季连衣裙展示 | `summer floral dress fashion`, `woman dress outdoor` |
| 2 | `cmrkgestc000pqrytjzti1n7f` | 秋季卫衣新品发布 | `hoodie fashion autumn`, `sweatshirt streetwear fall` |

### 美妆护肤 (beauty)

| # | ID | 标题 | 建议搜索词 |
|---|-----|------|----------|
| 3 | `cmrkgessu000bqryt0xh3y7hu` | 护肤品成分解析 | `skincare serum bottle`, `beauty cream product` |
| 4 | `cmrkgest7000lqrytlyruz95l` | 口红全色号试色 | `lipstick makeup cosmetics`, `lipstick swatch color` |
| 5 | `cmrkgeste000rqrytrhga2d5v` | 香水礼盒开箱 | `perfume bottle luxury`, `fragrance gift box` |

### 食品饮料 (food)

| # | ID | 标题 | 建议搜索词 |
|---|-----|------|----------|
| 6 | `cmrkgessw000dqryt65t6ywk1` | 零食开箱测评 | `colorful snacks chips`, `food packaging snack` |

### 3C数码 (3c)

| # | ID | 标题 | 建议搜索词 |
|---|-----|------|----------|
| 7 | `cmrkgessz000fqryte0b3fhd9` | 蓝牙耳机体验 | `wireless earbuds product`, `bluetooth earphone white` |
| 8 | `cmrkgesta000nqrytzhov9l1y` | 智能手表对比评测 | `smartwatch product photo`, `apple watch fitness` |

### 家居生活 (home)

| # | ID | 标题 | 建议搜索词 |
|---|-----|------|----------|
| 9 | `cmrkgest2000hqryt349oyucd` | 北欧风家居改造 | `scandinavian home decor`, `minimalist living room modern` |

### 运动户外 (sport)

| # | ID | 标题 | 建议搜索词 |
|---|-----|------|----------|
| 10 | `cmrkgest5000jqryth8xicom1` | 瑜伽服运动穿搭 | `yoga activewear woman`, `fitness clothing sportswear` |

### 鞋包配饰 (shoes-bags)

| # | ID | 标题 | 建议搜索词 |
|---|-----|------|----------|
| 11 | `cmrkgesth000tqrytyx5qn5a7` | 运动鞋功能展示 | `white sneakers product`, `running shoes athletic` |

### 母婴宠物 (baby-pet)

| # | ID | 标题 | 建议搜索词 |
|---|-----|------|----------|
| 12 | `cmrkgestj000vqryt18frwmhs` | 宠物零食推荐 | `dog treat pet food`, `cute dog snack` |

---

## 2. 搜图 Tips

### Unsplash
- 搜索 URL：`https://unsplash.com/s/photos/<关键词>`
- 图片 CDN：`https://images.unsplash.com/photo-{ID}?w=600&h=800&fit=crop`
- 获取 photo ID：在 Unsplash 点开图片，URL 中 `/photos/` 后面的部分就是 photo ID
- 竖版裁切：加参数 `?w=600&h=800&fit=crop&crop=entropy`

### Pexels
- 搜索 URL：`https://www.pexels.com/search/<关键词>/?orientation=portrait`
- 图片 CDN：直接复制 Pexels 提供的下载 URL
- Pexels 不需要裁切参数，默认提供多种尺寸

### 图片要求
- 竖版（portrait / 9:16 比例），至少 600px 宽 × 800px 高
- 公网可访问，无防盗链
- 尽量用 Unsplash 或 Pexels 的 CDN 直链，不要用短链接/重定向

---

## 3. 操作方式

### 方式 A：本地直接连 DB（有 DATABASE_URL）

如果本地能 SSH 端口转发到线上数据库：

```bash
cd /opt/ai-video  # 或本地项目路径
npx tsx scripts/templates-cli.ts set-cover --id <模板ID> --url "<图片URL>"
```

示例：
```bash
npx tsx scripts/templates-cli.ts set-cover \
  --id cmrkgessr0009qrytc3jcdgxh \
  --url "https://images.unsplash.com/photo-1527224441226fcd2e8e22b17?w=600&h=800&fit=crop"
```

### 方式 B：生成 SQL 脚本（推荐 — 线上执行）

本地 AI 搜完图后，生成如下 SQL 脚本，保存为 `update-covers.sql`，复制到服务器执行：

```sql
-- ============================================
-- 模板封面图批量更新
-- 执行方式: psql $DATABASE_URL -f update-covers.sql
-- 日期: （填入当天日期）
-- ============================================

BEGIN;

-- 1. 夏季连衣裙展示 (fashion)
UPDATE "Template" SET "thumbnailUrl" = '<填入URL>', "updatedAt" = NOW() WHERE id = 'cmrkgessr0009qrytc3jcdgxh';

-- 2. 护肤品成分解析 (beauty)
UPDATE "Template" SET "thumbnailUrl" = '<填入URL>', "updatedAt" = NOW() WHERE id = 'cmrkgessu000bqryt0xh3y7hu';

-- 3. 零食开箱测评 (food)
UPDATE "Template" SET "thumbnailUrl" = '<填入URL>', "updatedAt" = NOW() WHERE id = 'cmrkgessw000dqryt65t6ywk1';

-- 4. 蓝牙耳机体验 (3c)
UPDATE "Template" SET "thumbnailUrl" = '<填入URL>', "updatedAt" = NOW() WHERE id = 'cmrkgessz000fqryte0b3fhd9';

-- 5. 北欧风家居改造 (home)
UPDATE "Template" SET "thumbnailUrl" = '<填入URL>', "updatedAt" = NOW() WHERE id = 'cmrkgest2000hqryt349oyucd';

-- 6. 瑜伽服运动穿搭 (sport)
UPDATE "Template" SET "thumbnailUrl" = '<填入URL>', "updatedAt" = NOW() WHERE id = 'cmrkgest5000jqryth8xicom1';

-- 7. 口红全色号试色 (beauty)
UPDATE "Template" SET "thumbnailUrl" = '<填入URL>', "updatedAt" = NOW() WHERE id = 'cmrkgest7000lqrytlyruz95l';

-- 8. 智能手表对比评测 (3c)
UPDATE "Template" SET "thumbnailUrl" = '<填入URL>', "updatedAt" = NOW() WHERE id = 'cmrkgesta000nqrytzhov9l1y';

-- 9. 秋季卫衣新品发布 (fashion)
UPDATE "Template" SET "thumbnailUrl" = '<填入URL>', "updatedAt" = NOW() WHERE id = 'cmrkgestc000pqrytjzti1n7f';

-- 10. 香水礼盒开箱 (beauty)
UPDATE "Template" SET "thumbnailUrl" = '<填入URL>', "updatedAt" = NOW() WHERE id = 'cmrkgeste000rqrytrhga2d5v';

-- 11. 运动鞋功能展示 (shoes-bags)
UPDATE "Template" SET "thumbnailUrl" = '<填入URL>', "updatedAt" = NOW() WHERE id = 'cmrkgesth000tqrytyx5qn5a7';

-- 12. 宠物零食推荐 (baby-pet)
UPDATE "Template" SET "thumbnailUrl" = '<填入URL>', "updatedAt" = NOW() WHERE id = 'cmrkgestj000vqryt18frwmhs';

COMMIT;

-- 验证
SELECT id, title, "thumbnailUrl" FROM "Template" WHERE "isActive" = true ORDER BY "sortOrder";
```

### 服务器上执行 SQL

```bash
cd /opt/ai-video
# 先把 update-covers.sql 上传到服务器，然后：
psql "$DATABASE_URL" -f update-covers.sql
```

或用连接串直接执行：
```bash
PGPASSWORD=ai_video_2024 psql -h localhost -U ai_video -d ai_video -f update-covers.sql
```

---

## 4. 验证

```bash
# 服务器上确认
cd /opt/ai-video
npx tsx scripts/templates-cli.ts list | grep hasCover

# 或查 API
curl -s "http://127.0.0.1:3000/api/templates?pageSize=20" | python3 -m json.tool | grep thumbnailUrl
```

打开 `/templates` 页面，确认每个卡片都有封面图。

---

## 5. 当前状态

| 字段 | 值 |
|------|-----|
| 模板总数 | 12 |
| 已有封面 | 12（Flickr 占位图，品类不一定精准匹配） |
| 需要替换 | 建议全部替换为 Unsplash 精准匹配图 |

---

## 6. 文件索引

| 路径 | 用途 |
|------|------|
| [cover-images.md](cover-images.md) | 本指南 |
| [ops.md](ops.md) | 模板运维总手册 |
| [scripts/templates-cli.ts](../../scripts/templates-cli.ts) | 模板 CLI |
