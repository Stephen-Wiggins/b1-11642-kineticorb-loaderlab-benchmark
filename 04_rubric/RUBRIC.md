# 36 项自动化验收标准（B1-11642 / #02631 KineticOrb LoaderLab）

所有 36 项（`V-01..V-12`、`F-01..F-14`、`Q-01..Q-10`）由 `04_rubric/verify_rubric.mjs --strict --report 04_rubric/rubric_report.json` 在真实 Chromium 浏览器中实测判定（是/否）：

- **视觉维度（`V-01..V-12`）**：页眉深曜石色 `rgb(18, 17, 29)`、主舞台描边琥珀橙 `rgb(249, 115, 22)`、HUD 时间/进度/图层/阶段可见、`800×540` 主 SVG 与 `<filter id="kinetic-gooey">` 扩展边界 `(-25%, -25%, 150%, 150%)` 防裁切、12 轨道粒子、2 处热点、5 书签、3 图层独立隐藏、Reduced Motion 开关、`1440×900` & `1280×720` & `390×844` 零横向溢出、WCAG AA 对比度 `>= 4.5:1`。
- **功能维度（`F-01..F-14`）**：Play/Reset/1x↔2x 受控时钟倍速加倍、首尾书签跳转、滑块拉动、2 热点切换、3 图层独立开关、`.svg` XML 导出经 `DOMParser` 校验、Reduced Motion 禁用 Play、Seed 切换（`203442` vs `108`）与预设切换、分时刻 `0s→2s→4s→8s` 轨道节点位移与回退 `2.0s` 比特级复现。
- **定量维度（`Q-01..Q-10`）**：零 `console.error` / `pageerror`、12 轨道节点精确数、50% 进度严格半圆周长 `|offset - C/2| < 0.01px`、0%/100% `stroke-dashoffset` 闭环、图层归 `0 / 3`、导出 `.svg` 节点属性与 DOM 100% 一致、视口无溢宽、`typecheck && build` 退出码 0、输入素材 SHA256SUMS 完整。
