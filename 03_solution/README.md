# 渲染结构

Material.tsx 和 gyro.glsl 驱动三轴环的 WebGL 2 材质视图。MotionTimeline.ts 根据时间、预设和种子生成前后轨道坐标、拖尾采样与核心形状。GooeyFilterSvg.tsx 负责滤镜、矢量着色、仪表与画布微粒。LoaderGallery.tsx 维护预设、进度覆盖值和层级。

Locale.tsx 维护界面语言、文档语言和本地偏好。Studio.tsx 维护 8 秒时钟、单步、系统动效偏好与点击即时导出。浏览器端可用 window.__LOADER_DEBUG__.seekMs(2000) 定位，getState() 读取时钟。
