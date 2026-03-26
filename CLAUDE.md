# InlineNote - 项目开发规范

## 1. 项目概述

InlineNote 是一个基于 Chrome Manifest V3 架构的浏览器插件，通过"鼠标悬停+快捷键"让用户选中网页段落并调用 LLM 进行实时解析，以非侵入式卡片形式展示笔记。

### 技术栈

| 类别 | 技术 |
|------|------|
| 构建工具 | Vite 6 + @crxjs/vite-plugin |
| 前端框架 | React 19 |
| 语言 | TypeScript 5 (strict mode) |
| 样式 | Tailwind CSS 4 |
| 浏览器 | Chrome/Firefox MV3 |

### Build / Test / Run

```bash
# 安装依赖
npm install --legacy-peer-deps

# 开发模式 (Chrome)
npm run dev:chrome

# 开发模式 (Firefox)
npm run dev:firefox

# 构建生产版本
npm run build:chrome
npm run build:firefox

# 测试
npm test           # 运行测试（watch 模式）
npm run test:run   # 单次运行
npm run test:ui    # 浏览器 UI
```

### 测试框架

- **框架**: Vitest + jsdom
- **配置**: `vitest.config.ts`
- **Setup**: `src/test/setup.ts` (包含 Chrome API mock)
- **规范**: 测试文件命名 `*.test.{ts,tsx}`

---

## 2. 模块边界

```
src/
├── pages/
│   ├── background/          # Service Worker - LLM API 通信、网络代理
│   ├── content/             # Content Script - DOM 交互、Shadow DOM 笔记渲染
│   ├── popup/               # 弹窗 UI - 快捷操作、笔记概览
│   ├── options/             # 设置页面 - API Key、Prompt 模板管理
│   ├── newtab/              # 新标签页 (预留)
│   ├── devtools/            # DevTools 页面 (预留)
│   └── panel/               # 面板页面 (预留)
├── assets/                  # 静态资源
└── locales/                 # i18n 资源
```

### 模块职责

| 模块 | 职责 | 通信方式 |
|------|------|----------|
| `content/` | DOM 文本捕获、高亮反馈、Shadow DOM 卡片渲染 | `chrome.runtime.sendMessage` |
| `background/` | LLM API 请求、流式响应处理、本地存储 | `chrome.tabs.sendMessage` |
| `popup/` | 当前页笔记列表、导出功能 | `chrome.storage.local` |
| `options/` | 全局配置、API Key 管理 | `chrome.storage.local` |

---

## 3. 代码命名规范

### 文件命名

- **React 组件**: `PascalCase.tsx` (如 `NoteCard.tsx`)
- **工具函数**: `camelCase.ts` (如 `textExtractor.ts`)
- **类型定义**: `camelCase.ts` 或 `*.types.ts`
- **样式文件**: 与对应组件同名 `.css`

### 变量命名

| 类型 | 规范 | 示例 |
|------|------|------|
| React 组件 | PascalCase | `NoteCard`, `LlmStreamHandler` |
| 函数/变量 | camelCase | `extractText`, `handleStreamChunk` |
| 常量 | UPPER_SNAKE_CASE | `MAX_RETRY_COUNT`, `API_TIMEOUT` |
| 类型/接口 | PascalCase | `NoteData`, `LLMResponse` |
| 私有属性 | _camelCase | `_internalState` |

---

## 4. 开发禁区 (NEVER)

### 绝对禁止

1. **禁止在 Content Script 中直接操作原网页样式** - 必须使用 Shadow DOM 隔离
2. **禁止在 background/ 外的模块直接调用 fetch** - 所有 API 请求必须经过 background
3. **禁止在 Storage 中存储 DOM 引用或元素选择器** - 使用 URL 维度扁平化存储
4. **禁止提交明文 API Key** - 必须使用 `chrome.storage.local` 加密存储或提示用户输入
5. **禁止修改 `manifest.json` 手动** - 必须通过 `vite.config.*.ts` 配置
6. **禁止在 Content Script 中使用 `window.localStorage`** - 必须使用 `chrome.storage.local`
7. **禁止删除 `contentStyle.css`** - 该文件通过 `web_accessible_resources` 注入

### 架构红线

| 规则 | 原因 |
|------|------|
| Shadow DOM 隔离 | 防止样式污染宿主网页 |
| 消息传递通信 | Manifest V3 要求 Service Worker 与 Content Script 分离 |
| URL 维度存储 | DOM 变化时保持笔记稳定，避免 DOM 锚点追踪复杂性 |
| 流式响应 | 降低用户等待焦虑，提升体验 |

---

## 5. 文档索引

| 文档 | 路径 | 用途 |
|------|------|------|
| 概要设计 | `docs/project_summary.md` | 系统架构设计文档 |
| 功能任务列表 | `feature-task-list.json` | 开发任务跟踪 |
| 问题解决记录 | `docs/problem-solved/` | 技术痛点与解决方案 |
| 开发进度日志 | `docs/progress-log/` | Feature 完成情况追踪 |

---

## 6. 开发流程

1. 从 `feature-task-list.json` 领取任务
2. 使用 `superpowers` 工作流进行任务开发, 完成后更新任务状态为 `passed`
3. 在 `docs/progress-log/progress-entries/` 添加进度记录
4. 在 `docs/problem-solved/problem-entries/` 记录技术难点（如有）
5. 提交时关联相关 Feature/Issue
