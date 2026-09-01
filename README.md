# SmartNote Stick · AI 课堂学习助手

> 一个面向真实课堂场景的 AI 学习闭环：**录音 → 转写 → 结构化笔记 → 薄弱点诊断 → 复习辅导**。
>
> 前端 React + TypeScript 全栈项目，配套零依赖 Node 后端（内置 SQLite）。从「真实可信」出发设计：录音链路、AI 链路都实现了**真实服务接入 + 本地优雅回退**的双模式，无密钥也能完整演示。

---

## ✨ 核心亮点

- **完整的 AI 学习闭环**：一次录音，自动产出「时间戳笔记 + 关键词 + 薄弱点诊断 + 复习路径」，不是孤立的 demo 页面。
- **双模式降级架构**：火山 ASR / Dify 工作流 / 大模型对话全部支持真实接入，同时内置本地 mock 回退——**无任何密钥也能跑通全流程**。
- **零依赖轻量后端**：`scripts/server.mjs` 单文件用 Node 原生 `http` + `node:sqlite`，无 npm 依赖，内置 SQLite 持久化 + 录音落盘。
- **手写 3D 几何实验室**：不依赖 Three.js，自研「顶点 → 旋转矩阵 → 透视投影」渲染引擎，6 种几何体（含曲面细分建模的圆柱/圆锥/球体）可拖拽旋转。
- **统一字段契约**：前后端数据模型统一，消除新旧字段漂移，代码可读性高。

---

## 🧭 功能模块

| 模块 | 说明 | 关键能力 |
|---|---|---|
| **今日课程** | 课程概览、录音波形、学习进度 | 录音控制、处理阶段可视化 |
| **知识笔记** | 带时间戳的课堂笔记 | 关键词高亮、密度标记、回放定位 |
| **薄弱点** | 自动识别的知识漏洞清单 | 置信度、掌握度、复习路径 |
| **AI 导师** | 围绕薄弱点一对一答疑 | 对话 + 随堂测验 + 复习卡片 |
| **几何实验室** | 空间认知增强 | 3D 拖拽、知识热点、AI 动态出题 |
| **记忆档案** | 学习记忆归档 | 原始录音、结构化知识 |
| **AI 外教** | 规划中（占位） | 待接入语音陪练 |

---

## 🏗️ 技术架构

```
┌─────────────────────────── 前端 (Vite + React 18 + TS) ───────────────────────────┐
│  App.tsx（React Router 路由 + 状态编排）                                          │
│    ├─ Dashboard / NotesViewer / AITutor / WeakPoints / Archive                   │
│    ├─ GeometryLabRevised（自研 3D 引擎 + AI 出题）                                 │
│    └─ AITeacherV3（占位卡片）                                                      │
│  services/（前后端交互层，统一字段契约）                                           │
│    ├─ audioProcessing.ts   录音 → 火山 ASR → Dify（remote/mock 双模式）           │
│    ├─ studyProcessing.ts   transcript → Dify 文本工作流                           │
│    ├─ tutorChat.ts         AI 导师对话（openai-compatible / Dify Chat）           │
│    └─ geometry-data.ts     几何体数据 + 内置题库 + AI 动态出题                      │
└───────────────────────────────────────────────────────────────────────────────────┘
                              │ HTTP (fetch)
                              ▼
┌─────────────────────── 后端 (scripts/server.mjs) ────────────────────────────────┐
│  单一 Node 入口（node:http + node:sqlite，零 npm 依赖）                            │
│    ├─ /api/audio/process       录音 → 火山 ASR → Dify Workflow                    │
│    ├─ /api/study/process-text  transcript → Dify Workflow                         │
│    ├─ /api/tutor/chat          AI 导师（Dify Chat / OpenAI-compatible）            │
│    ├─ /api/tutor/quiz          几何 AI 出题                                        │
│    └─ /api/sessions|notes|weakpoints|recordings   SQLite 查询                     │
│  录音落盘 storage/，数据持久化 storage/smart-note-stick.db                        │
└───────────────────────────────────────────────────────────────────────────────────┘
                              │
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
     火山引擎 ASR          Dify 工作流       豆包 / DeepSeek 模型
```

---

## 🚀 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 启动后端（终端 1）
npm run server

# 3. 启动前端（终端 2）
npm run dev
```

浏览器打开 http://localhost:5173。后端根路径 http://127.0.0.1:8000 会显示服务状态。

> 💡 **无需配置即可演示**：默认走本地 mock 回退，完整跑通「录音 → 笔记 → 薄弱点 → 复习」闭环。

### 接入真实 AI 链路（可选）

```bash
cp .env.example .env   # 填入真实密钥
```

| 能力 | 所需配置 |
|---|---|
| 火山 ASR 转写 | `VOLCENGINE_ASR_*` |
| Dify 文本结构化 | `DIFY_API_KEY` |
| AI 导师对话 | `TUTOR_MODEL_API_KEY`（豆包 / DeepSeek，OpenAI-compatible） |

并把 `VITE_AUDIO_PROCESS_MODE` 从 `mock` 改为 `remote`。

---

## 📁 目录结构

```
src/
  app/
    App.tsx                # 路由 + 状态编排
    study-data.ts          # 数据模型与种子数据
    geometry-data.ts       # 几何体建模 + 题库 + AI 出题
    components/            # 各视图组件
    services/              # 前后端交互层（统一契约）
  styles/                  # Tailwind + 主题
scripts/
  server.mjs               # 统一后端（推荐，零依赖 + SQLite）
  dev.bat                  # Windows 一键启动脚本
guidelines/                # 设计指南 + Dify 工作流参考
```

---

## 🛠️ 技术栈

- **前端**：React 18 · TypeScript · Vite 6 · Tailwind 4 · shadcn/ui（Radix）· React Router 7 · Recharts
- **后端**：Node 原生 `http` + `node:sqlite`（零 npm 依赖）
- **AI 服务**：火山引擎 ASR · Dify 工作流 · 豆包 / DeepSeek（OpenAI-compatible）

---

## 📝 工程实践

- **降级容错**：所有远程 AI 调用带超时 + 失败回退本地，保证演示永不「白屏」。
- **数据契约统一**：`clean_text` / `note` / `weak_points` 等字段前后端对齐，兼容历史字段。
- **代码整洁**：移除死代码与冗余脚本，单一后端入口，清晰的模块边界。

---

## 构建

```bash
npm run build   # 产物输出到 dist/
```
