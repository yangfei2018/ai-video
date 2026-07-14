# 默认 BGM 说明

Worker 在 `ENABLE_LIGHT_POST=true` 时自动混入 BGM，查找顺序：

1. `LIGHT_POST_BGM` 环境变量指定的文件
2. `assets/bgm/default.mp3`（放置授权商用音乐于此，优先使用）
3. `assets/bgm/default.wav`（占位环境音垫，由 `node scripts/gen-placeholder-bgm.mjs` 生成，无版权问题但仅作垫底）

```
ENABLE_LIGHT_POST=true
LIGHT_POST_CTA=Shop Now
# LIGHT_POST_BGM=assets/bgm/your-licensed-track.mp3
```

若 BGM 文件都不存在，轻后期仅烧录片尾 CTA 字幕。

**正式上线前请替换为授权过的无版权 / 商用许可音乐并命名为 `default.mp3`。**
