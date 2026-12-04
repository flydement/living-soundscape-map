# 🎧 角落留声机 · 私人「生活声景地图」 (Living Soundscape Map v2.0)

线上体验地址：**https://flydement.github.io/living-soundscape-map/**

> **TypeScript + Vite + 纯 Web Audio API 多页声学工作室** · 晨雾声学馆（亮色）× 夜幕声场室（暗色）双主题 · 5 大独立路由页面 · 常驻全局播控坞

## 核心改造亮点（v2.0）

### 1. 信息架构拆分：5 大独立路由页面 + 常驻全局播控坞
告别旧版将地图、混音、示波器、配方、定时与录音全部堆叠在单页的拥挤布局，通过 Hash 路由（完美兼容 GitHub Pages 刷新直达）拆分为 5 个聚焦页面，切换路由时底层 Web Audio 声景无缝持续运行：

- **`#/map` 声景地图**：全新蓝图风「南岸旧城」矢量社区地图，支持按类别筛选（自然天气 / 城市烟火 / 室内静谧 / 我的收录），点选地标开启声波涟漪并联动右侧「声景故事与空间调节卡」，点击空白处携带坐标直达收录页。
- **`#/mixer` 多轨混音台**：60fps High-DPI 实时示波/频谱分析窗 + dB 表 + **空间暖度低通滤镜（Warmth EQ）** + 10 组内置声景与自定义音轨推子，每轨新增 **立体声声像（L/C/R Pan）** 与 **独奏试听（Solo）**，支持生成可直达复现的 **混音分享链接**（`#/mixer?mix=...`）。
- **`#/scenes` 场景配方与档案**：内置 6 组策展场景配方（雨夜写稿、黑胶自习室、周日赖床、深夜赶路、森林深呼吸、午后发呆），管理个人保存配方与自定义录音档案，支持 **JSON 备份导出/导入**。
- **`#/focus` 专注与助眠**：无干扰呼吸光环声场室（光环实时响应 Web Audio RMS 能量），支持番茄专注与助眠渐隐模式（助眠模式自动柔化高频），结束前 7 秒平滑淡出。
- **`#/collect` 收录角落声景**：独立双栏外景采集工作台，支持麦克风录制（≤20 秒 + 实时电平表）与本地短音频拖拽上传（格式与 12MB 上限校验 + 清晰错误提示），音频二进制持久化至 **IndexedDB**（告别 `localStorage` 5MB 溢出）。

### 2. 纯 Web Audio API 程序化声景引擎升级（10 组零依赖合成器）
完整保留原 8 组经典城市声景（阳台雨打铁皮、早餐店蒸汽、深夜末班地铁、老式风扇蝉鸣、冬夜炉火、图书馆旧钟、黄昏江浪、凌晨便利店），新增 2 组高人气声景：
- **槐荫林间晨风鸟鸣**（树冠风声 LFO + 立体声画眉远鸣）
- **旧书店黑胶底噪与雨窗**（模拟黑胶暖底噪 + 33⅓ RPM 轻微唱盘低频 + 有机炒豆质感）

## 技术栈与目录结构

- **语言与构建**：TypeScript (Strict Mode) + Vite 6（`base: './'`，生产产物输出至 `docs/` 目录直接供 GitHub Pages 发布）
- **音频与存储**：Web Audio API + MediaRecorder + IndexedDB + localStorage（兼容 v1 配方自动迁移）

```text
living-soundscape-map/
├── index.html                  # SPA 入口与顶部 5 路由导航 + 底部常驻播放坞
├── vite.config.ts              # Vite 配置（relative base + docs/ 构建输出）
├── tsconfig.json               # 严格 TypeScript 编译配置
├── src/
│   ├── main.ts                 # 应用启动、Hash 路由调度与全局快捷键
│   ├── router.ts               # Hash 路由解析与链接生成
│   ├── types.ts                # 全局 TypeScript 类型定义
│   ├── audio/engine.ts         # 10 组程序化合成 + Stereo Pan + Warmth EQ
│   ├── data/soundscapes.ts     # 10 个内置地标、6 组策展配方与矢量图标
│   ├── store/
│   │   ├── state.ts            # 响应式全局状态管理与定时淡出控制
│   │   └── audioDb.ts          # IndexedDB 自定义音频二进制存储
│   ├── components/
│   │   ├── dock.ts             # 跨路由底部常驻播放坞
│   │   ├── visualizer.ts       # 60fps 示波器 / 频谱 / 专注呼吸光环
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
