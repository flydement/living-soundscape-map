# 🎧 角落留声机 · 私人「生活声景地图」 (Living Soundscape Map v2.5)

线上体验地址：**https://flydement.github.io/living-soundscape-map/**

> **TypeScript + Vite + 纯 Web Audio API 多页声学工作室** · 晨雾声学馆（亮色）× 夜幕声场室（暗色）双主题 · 5 大独立路由页面 · 常驻全局播控坞

## 核心亮点与持续优化（v2.5）

### 1. 信息架构拆分：5 大独立路由页面 + 常驻全局播控坞
通过 Hash 路由（完美兼容 GitHub Pages 刷新直达）拆分为 5 个聚焦页面，切换路由时底层 Web Audio 声景无缝持续运行：

- **`#/map` 声景地图**：蓝图风「南岸旧城」矢量社区地图，含 **12 个内置程序化声景地标**，支持按类别筛选、**🎲 随机灵感混音** 一键跨类别组合声场、点击地标联动右侧故事与声像调节卡、以及 **🖼️ 存明信片** 导出高清 PNG。
- **`#/mixer` 多轨混音台**：60fps High-DPI 实时示波/频谱分析窗 + dB 表 + 主控三总线（**主输出电平** / **空间暖度 Warmth EQ** / **空间混响 Space Reverb 卷积混响**）；支持「仅看运行中」过滤、点击 `PAN` 数值一键回中（`C`）、独奏试听（`S`）、混音直达链接分享与高清明信片导出。
- **`#/scenes` 场景配方与档案**：内置 **8 组策展生活场景配方**（支持按 `深度专注 / 自然放空 / 独处疗愈 / 助眠小憩` 心境筛选），每张配方卡片支持一键启声、链接分享与明信片下载；支持个人配方保存与 JSON 备份导入/导出。
- **`#/focus` 专注与助眠**：呼吸光环声场室（光环实时响应 Web Audio RMS 能量），新增 **🫁 4-4-6 呼吸引导**（吸气 4s → 屏息 4s → 呼气 6s）、**今日累计沉淀时长统计** 与 **⛶ 沉浸全屏模式**，定时结束前 7 秒平滑淡出。
- **`#/collect` 收录角落声景**：双栏外景采集工作台，支持麦克风录制（≤20 秒 + 实时电平表）与本地短音频拖拽上传，新增 **真实 AudioBuffer 声样波形预览 Canvas**，音频二进制持久化至 **IndexedDB**。

### 2. 纯 Web Audio API 程序化声景引擎（12 组零依赖合成器 + 卷积混响）
在原有 10 组声景基础上，v2.5 新增 2 组高人气治愈声景与主总线 **Space Reverb**（程序化衰减立体声脉冲响应 `ConvolverNode` 干湿并联）：
- **古寺檐下铜铃与远风**（庭院微风滤波 + 五声音阶铜铃泛音偶发轻响）
- **窗台橘猫呼噜与轻雨**（25.5Hz 柔和呼噜调制 + 慢呼吸节律 + 细雨敲窗）

## 技术栈与目录结构

- **语言与构建**：TypeScript (Strict Mode) + Vite 6（`base: './'`，生产产物输出至 `docs/` 目录直接供 GitHub Pages 发布）
- **音频与存储**：Web Audio API + ConvolverNode + MediaRecorder + IndexedDB + localStorage

```text
living-soundscape-map/
├── index.html                  # SPA 入口与顶部 5 路由导航 + 底部常驻播放坞
├── vite.config.ts              # Vite 配置（relative base + docs/ 构建输出）
├── tsconfig.json               # 严格 TypeScript 编译配置
├── src/
│   ├── main.ts                 # 应用启动、Hash 路由调度与全局快捷键
│   ├── router.ts               # Hash 路由解析与链接生成
│   ├── types.ts                # 全局 TypeScript 类型定义
│   ├── audio/engine.ts         # 12 组程序化合成 + Stereo Pan + Warmth EQ + Space Reverb
│   ├── data/soundscapes.ts     # 12 个内置地标、8 组策展配方与矢量图标
│   ├── store/
│   │   ├── state.ts            # 响应式全局状态、随机灵感混音、今日专注时长与定时淡出
│   │   └── audioDb.ts          # IndexedDB 自定义音频二进制存储
│   ├── components/
│   │   ├── dock.ts             # 跨路由底部常驻播放坞
│   │   ├── visualizer.ts       # 60fps 示波器 / 频谱 / 专注呼吸光环
│   │   ├── postcard.ts         # 900×1200 高清声景明信片 PNG 生成器
│   │   └── toast.ts            # 分级提示条
│   ├── pages/                  # 5 个独立功能路由页
│   └── styles/                 # 晨雾亮色 × 夜幕暗色双主题设计令牌与样式
└── docs/                       # Vite 生产构建产物（GitHub Pages 发布目录）
```

## 本地开发与构建

```bash
npm install
npm run typecheck   # TypeScript 严格类型检查
npm run dev         # 启动 Vite 本地开发服务器
npm run build       # 类型检查 + Vite 生产打包至 docs/
npm run preview     # 本地预览生产构建产物
```

## 快捷键

- `Space`：全局静音 / 恢复（待机时一键启动默认声景）
- `1` – `5`：快速切换 5 大功能路由页面
