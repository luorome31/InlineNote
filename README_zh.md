# InlineNote

> [English](./README.md) | 中文版

<div align="center">
  <img src="./public/icon-128.png" alt="InlineNote 图标" width="64" height="64" />
</div>

一款轻量级浏览器插件,可在网页上捕获笔记并提供 LLM 驱动的 AI 分析。悬停任意段落,按下快捷键,即可在不干扰原网页样式的情况下,以非侵入式卡片形式展示"原文+AI 解析"。

<p align="center">
  <img src="https://img.shields.io/badge/React-19.2-blue" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-5.8-blue" alt="TypeScript">
  <img src="https://img.shields.io/badge/Chrome%20Extension-MV3-green" alt="Chrome Extension">
</p>

## 功能特性

- **内联标注** — 选中网页任意段落,即可获得 AI 分析结果,直接显示在段落下方
- **流式响应** — 支持 SSE 流式传输,AI 回答实时逐字显示
- **多 Provider 支持** — 支持 OpenAI、DeepSeek、SiliconFlow、TogetherAI、Ollama 及任何 OpenAI 兼容 API
- **站点级开关** — 可针对特定网站启用或禁用插件
- **思考内容过滤** — 可切换显示/隐藏 AI 推理内容(如 DeepSeek 等模型的 `<think>` 块)
- **Markdown 导出** — 将当前页面所有笔记导出为格式化的 Markdown 文件

## 工作原理

1. 将鼠标**悬停**在网页任意段落上
2. 按住 **`Alt`** 键查看高亮反馈
3. **Alt+Click** 捕获文本并触发 AI 分析
4. 在段落下方查看可折叠的 AI 响应卡片
5. 按 **`Esc`** 关闭卡片
6. 点击扩展图标可导出当前页面所有笔记

### 截图展示

<img src="./public/example-image.png" alt="InlineNote 弹窗界面" width="400" />

## 安装

### 前置要求

- Node.js 18+
- npm 9+

### 从源码构建

```bash
# 安装依赖
npm install --legacy-peer-deps

# 构建 Chrome 版本
npm run build:chrome

# 构建 Firefox 版本
npm run build:firefox
```

### 加载到浏览器

**Chrome / Chromium 内核浏览器:**

1. 打开 `chrome://extensions/`
2. 启用**开发者模式**
3. 点击**加载已解压的扩展程序**
4. 选择 `dist_chrome` 目录

**Firefox:**

1. 打开 `about:debugging#/runtime/this-firefox`
2. 点击**临时加载附加组件**
3. 选择 `dist_firefox/manifest.json`

## 配置

1. 点击浏览器工具栏中的 InlineNote 图标
2. 点击**设置**(齿轮)图标打开选项页面
3. 添加支持 Provider 的 API Key
4. 可按需自定义提示词模板

### 支持的 Provider

| Provider    | 默认模型                         | API 格式    |
| ----------- | -------------------------------- | ----------- |
| OpenAI      | `gpt-3.5-turbo`                  | OpenAI      |
| DeepSeek    | `deepseek-chat`                  | OpenAI 兼容 |
| SiliconFlow | `deepseek-chat`                  | OpenAI 兼容 |
| TogetherAI  | `meta-llama/Llama-3-70b-chat-hf` | OpenAI 兼容 |
| Ollama      | `llama3`                         | OpenAI 兼容 |
| Custom      | 用户定义                         | OpenAI 兼容 |

## 快捷键

| 快捷键       | 操作                   |
| ------------ | ---------------------- |
| `Alt` (按住) | 预览悬停元素的高亮效果 |
| `Alt+Click`  | 捕获文本并创建笔记     |
| `Esc`        | 关闭当前笔记卡片       |

## 架构

```
src/
├── pages/
│   ├── content/       # Content Script - DOM 交互、Shadow DOM 渲染
│   ├── background/    # Service Worker - LLM API 通信、存储
│   ├── popup/        # 弹窗 UI - 快捷操作、笔记概览
│   └── options/      # 选项页面 - API Key、提示词模板管理
```

**通信流程:**

```
Content Script ──message──> Background Worker ──fetch──> LLM API
                              │                          │
                              │                          (streaming SSE)
                              │                          │
Content Script <──message─── Background Worker <──────────┘
     │                              │
     └── Shadow DOM 卡片更新 ◄────────┘
```

## 技术栈

| 类别     | 技术                           |
| -------- | ------------------------------ |
| 构建工具 | Vite 6 + @crxjs/vite-plugin    |
| 框架     | React 19                       |
| 语言     | TypeScript 5 (strict mode)     |
| 样式     | Tailwind CSS 4                 |
| 浏览器   | Chrome / Firefox (Manifest V3) |
| 测试     | Vitest + jsdom                 |

## 开发

```bash
# 运行测试
npm test           # 监听模式
npm run test:run   # 单次运行
npm run test:ui    # UI 模式

# 代码检查与格式化
npm run lint        # ESLint
npm run format      # Prettier

# 类型检查
npm run typecheck
```

## 开源许可

MIT
