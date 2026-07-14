# 执行模板封面图更新

> 将此文档内容粘贴给服务器上的 AI（Claude Code），它会自动完成。

## 任务

更新 `47.121.140.199` 服务器上 ai-video 数据库中 12 个电商模板的封面图为 Unsplash 高清图。

## 执行步骤

```bash
cd /opt/ai-video
git pull origin master
PGPASSWORD=AV_2024_PG_Secure psql -h localhost -U ai_video -d ai_video -f update-covers.sql
```

## 验证

返回的 SELECT 结果中每个模板的 `thumbnailUrl` 应该是 `https://images.unsplash.com/photo-...` 格式。

然后 `pm2 restart ai-video`，打开 `http://47.121.140.199/templates` 确认每个卡片都有封面图。
