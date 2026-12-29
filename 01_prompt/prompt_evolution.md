# 三轮需求演进记录（#11642 / #02631 KineticOrb LoaderLab）

| 轮次 | 客户追加诉求 | 技术解决重点 | 对应实现文件 |
| :--- | :--- | :--- | :--- |
| V1 | 搭建深曜石琥珀风多轨道原子环骨架与参考蓝图对齐 | 建立 `800×540` SVG 坐标体系、`#12111D` / `#F97316` 令牌与 Canvas2D 同步微粒背景 | `03_solution/src/styles.css`, `LoaderGallery.tsx` |
| V2 | 增加 SVG Gooey 液态融合与 0%–100% 精准进度弧，修复软渲染截断问题 | 为 `<filter>` 设 `±25%` 安全边距；用 `C=2πR` 计算精确弧长及 `50% = C/2` 校验；补齐 4 预设 / 3 图层 / 2 热点 | `03_solution/src/GooeyFilterSvg.tsx`, `MotionTimeline.ts` |
| V3 | 增加确定性 `seekMs`、`prefers-reduced-motion` 降级与 `.svg`/离线导出 | 固定步长时间轴 + `matchMedia` 与显式开关双保障 + `DOMParser` 可校对 `.svg` 序列化 + 单文件 `KineticOrb-02631.html` | `03_solution/src/MotionTimeline.ts`, `04_rubric/offline.mjs` |
