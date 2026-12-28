# 03_solution — KineticOrb LoaderLab #11642 参考成品

核心模块划分：
- `src/MotionTimeline.ts`：固定步长时间轴、种子化多轨道运动方程与 `R=168` 弧长映射（`50%` 严格半圆周长）。
- `src/GooeyFilterSvg.ts`：SVG Gooey 滤镜（`x="-25%" y="-25%" width="150%" height="150%"` 防软渲染裁切）与独立 `.svg` XML 序列化导出器。
- `src/LoaderGallery.tsx`：Canvas2D 同步粒子背景、主 SVG 舞台、4 套预设、3 图层开关、2 热点检查器与 `prefers-reduced-motion` 无障碍控制。
