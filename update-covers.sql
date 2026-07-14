-- ============================================
-- 模板封面图批量更新 (Unsplash 高清图)
-- 执行方式:
--   PGPASSWORD=AV_2024_PG_Secure psql -h localhost -U ai_video -d ai_video -f update-covers.sql
-- 日期: 2026-07-14
-- ============================================

BEGIN;

-- 1. 夏季连衣裙展示 (fashion)
UPDATE "Template" SET "thumbnailUrl" = 'https://images.unsplash.com/photo-1520026582657-4daf5bb60adb?w=600&h=800&fit=crop', "updatedAt" = NOW() WHERE id = 'cmrkgessr0009qrytc3jcdgxh';

-- 2. 护肤品成分解析 (beauty)
UPDATE "Template" SET "thumbnailUrl" = 'https://images.unsplash.com/photo-1576426863848-c21f53c60b19?w=600&h=800&fit=crop', "updatedAt" = NOW() WHERE id = 'cmrkgessu000bqryt0xh3y7hu';

-- 3. 零食开箱测评 (food)
UPDATE "Template" SET "thumbnailUrl" = 'https://images.unsplash.com/photo-1580314552228-5a7ce023fc9e?w=600&h=800&fit=crop', "updatedAt" = NOW() WHERE id = 'cmrkgessw000dqryt65t6ywk1';

-- 4. 蓝牙耳机体验 (3c)
UPDATE "Template" SET "thumbnailUrl" = 'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?w=600&h=800&fit=crop', "updatedAt" = NOW() WHERE id = 'cmrkgessz000fqryte0b3fhd9';

-- 5. 北欧风家居改造 (home)
UPDATE "Template" SET "thumbnailUrl" = 'https://images.unsplash.com/photo-1449247709967-d4461a6a6103?w=600&h=800&fit=crop', "updatedAt" = NOW() WHERE id = 'cmrkgest2000hqryt349oyucd';

-- 6. 瑜伽服运动穿搭 (sport)
UPDATE "Template" SET "thumbnailUrl" = 'https://images.unsplash.com/photo-1579454566790-f9e5697ddf36?w=600&h=800&fit=crop', "updatedAt" = NOW() WHERE id = 'cmrkgest5000jqryth8xicom1';

-- 7. 口红全色号试色 (beauty)
UPDATE "Template" SET "thumbnailUrl" = 'https://images.unsplash.com/photo-1625093742435-6fa192b6fb10?w=600&h=800&fit=crop', "updatedAt" = NOW() WHERE id = 'cmrkgest7000lqrytlyruz95l';

-- 8. 智能手表对比评测 (3c)
UPDATE "Template" SET "thumbnailUrl" = 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=600&h=800&fit=crop', "updatedAt" = NOW() WHERE id = 'cmrkgesta000nqrytzhov9l1y';

-- 9. 秋季卫衣新品发布 (fashion)
UPDATE "Template" SET "thumbnailUrl" = 'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=600&h=800&fit=crop', "updatedAt" = NOW() WHERE id = 'cmrkgestc000pqrytjzti1n7f';

-- 10. 香水礼盒开箱 (beauty)
UPDATE "Template" SET "thumbnailUrl" = 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=600&h=800&fit=crop', "updatedAt" = NOW() WHERE id = 'cmrkgeste000rqrytrhga2d5v';

-- 11. 运动鞋功能展示 (shoes-bags)
UPDATE "Template" SET "thumbnailUrl" = 'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=600&h=800&fit=crop', "updatedAt" = NOW() WHERE id = 'cmrkgesth000tqrytyx5qn5a7';

-- 12. 宠物零食推荐 (baby-pet)
UPDATE "Template" SET "thumbnailUrl" = 'https://images.unsplash.com/photo-1508609540374-67d1601ba520?w=600&h=800&fit=crop', "updatedAt" = NOW() WHERE id = 'cmrkgestj000vqryt18frwmhs';

COMMIT;

-- 验证
SELECT id, title, "thumbnailUrl" FROM "Template" WHERE "isActive" = true ORDER BY "sortOrder";
