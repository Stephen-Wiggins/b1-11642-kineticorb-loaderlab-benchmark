# 原始委托需求：KineticOrb LoaderLab #11642（SVG 与动画·加载动画·专家）

## 项目背景与三轮委托演进

### Turn 1 — 深曜琥珀矢量舞台、多轨道原子环与参考构图对齐
围绕 `02_inputs/blueprint_11642.svg` 与 `02_inputs/spec_11642_kineticorb_loa.json`，实现 **KineticOrb LoaderLab #11642** SVG 加载动画工作台：
- 顶部栏采用高对比深曜石配色 `#12111D`，主舞台描边与高亮选用灼焰琥珀 `#F97316` 与等离青 `#22D3EE`，正文与辅助文本对比度均达到 WCAG AA（`>= 4.5:1`）。
- 构建 `800×540` SVG 主舞台，包含中心等离子核、3 条倾斜椭圆原子轨道与实时时间轴状态栏（`t=0.0s / 8.0s`、图层计数 `Layers: 3 / 3`、进度读数）。

### Turn 2 — SVG Gooey Filter 液态融合、0%–100% 可控进度弧与图层面控制
1. 为轨道电子束注入 **SVG Gooey 液态融合滤镜**（`feGaussianBlur` + `feColorMatrix`），并在 `<filter id="kinetic-gooey">` 显式声明扩展区域 `x="-25%" y="-25%" width="150%" height="150%"` 与高精度边界守卫，避免软件光栅化（SwiftShader）裁剪模糊光晕。
2. 实现可控进度展示圆环（半径 `R=168`、`C = 2πR`）：进度滑块 `0% -> 100%` 与 `stroke-dashoffset = C * (1 - p/100)` 严格线性映射，`50%` 时 `stroke-dashoffset` 误差 `< 0.001px` 精确等于半圆周长 `C / 2`；支持「同步时间进度」与手动精确拉动。
3. 提供 4 套加载预设（`atomic-fusion`、`gooey-droplets`、`orbit-calibration`、`plasma-vortex`）、3 个 `<g data-layer>` 独立图层开关（`field`、`gooey-orbits`、`progress-hud`）、3 个确定性种子切换（`203442` / `108` / `42`）、2 处舞台热点检查器与 5 个时间书签。

### Turn 3 — 确定性步进、`prefers-reduced-motion` 无障碍降噪与自包含导出
1. 状态计算、Canvas2D 引力微粒场与 SVG 渲染完全解耦至 `MotionTimeline.ts / GooeyFilterSvg.ts / LoaderGallery.tsx`，支持固定步长、倍速（`1x / 2x`）、播放/暂停/重置及确定性 `seekMs` 跳转，回退到 `t=2.0s` 时节点坐标比特级复现。
2. 响应系统 `prefers-reduced-motion: reduce` 并提供显式「Reduced Motion」无障碍开关：启用后自动暂停动画、锁定播放按钮、收敛 Gooey 模糊强度至静态清晰稳定态。
3. 支持一键导出纯正 `.svg` 矢量文件（保留当前预设底色、图层显隐、Gooey 滤镜定义与精确瞬时节点坐标），同时提供零外部请求的离线单文件 `KineticOrb-02631.html`，桌面 `1440×900` / `1280×720` 与移动端 `390×844` 均零横向溢出。
