# 概要设计文档：InlineNote

## 1. 项目概述

本系统是一个基于 Chrome Manifest V3 架构的浏览器插件。旨在为用户提供沉浸式的网页阅读与笔记体验。用户可以通过“鼠标悬停 + 快捷键”快速选中网页段落，调用本地或云端 LLM API 进行实时内容解析，并将“原文+解析结果”以不污染原网页样式的卡片形式展示在段落下方。系统支持按网页维度管理笔记，并支持一键导出为标准的 Markdown 文件。

**核心设计原则：**

- **非侵入性：** 笔记 UI 必须与宿主网页样式完全隔离（采用 Shadow DOM）。
- **轻量化存储：** 放弃复杂的 DOM 锚点追踪，以 URL 为维度扁平化存储数据。
- **数据主权：** 纯前端实现本地 Markdown 渲染与下载，不依赖后端数据库。
## 2. 系统整体架构

系统采用标准的现代浏览器插件架构，各司其职，通过 Message Passing（消息传递）进行通信。
- **Content Script (内容脚本):** 负责 DOM 交互。监听用户输入，提取网页文本，并在网页中注入并渲染笔记 UI（Shadow DOM）。
- **Background Service Worker (后台服务):** 系统的“大脑”与网络代理。负责接收 Content Script 的解析请求，向外部 LLM API 发起网络请求（支持流式响应），并将数据中转存入本地。
- **Popup UI (弹窗界面):** 提供高频的快捷操作，如一键开关、当前页笔记概览与当前页导出功能。
- **Options UI (设置页面):** 提供低频的全局配置，如 LLM API Key 设置、自定义 Prompt 模板管理及全局笔记数据导出。
## 3. 核心功能模块设计

### 3.1 文本捕获与高亮模块 (Content Script)

- **精确触达:** 监听全局 `mousemove` 事件，结合 `document.elementFromPoint` 获取当前元素。
- **智能扩选:** 向上遍历 DOM 树，寻找最近的语义块级元素（如 `<p>`, `<div>`, `<section>`），过滤掉过短的内联标签。
- **预检反馈:** 当用户按住特定修饰键（如 `Alt`）时，给命中元素临时添加半透明的 `background-color`，提供视觉反馈。
### 3.2 LLM 通信与调度模块 (Background Worker)
- **跨域请求:** 封装 `fetch` 请求，对接 OpenAI 兼容格式的 API（支持 DeepSeek、GPT 等）或本地部署的模型接口。
- **流式处理 (Streaming):** 解析 HTTP SSE (Server-Sent Events) 流。将接收到的 Token 块通过 `chrome.tabs.sendMessage` 实时推送回 Content Script，实现打字机渲染效果，降低用户等待焦虑。
### 3.3 笔记渲染模块 (Content Script)
- **样式隔离:** 在目标段落的 `insertAdjacentElement('afterend')` 位置插入一个自定义 `<div>`。将该 `<div>` 挂载为 `attachShadow({ mode: 'open' })`。
- **交互控制:** 在 Shadow DOM 内部构建卡片 UI，包含：折叠/展开下拉按钮、原文引用区、AI 回答区（支持 Markdown 渲染）、删除按钮。
### 3.4 数据持久化与导出模块 (Popup / Options)
- **扁平化存储:** 使用 `chrome.storage.local` 或 IndexedDB。以 URL 为 Key，存储该页面的标题及笔记数组。
- **Markdown 生成:** 遍历目标 URL 下的笔记数组，按预设模板字符串拼接成 Markdown 格式（原文使用 blockquote `>` 包裹）。
- **本地下载:** 利用 `Blob` 和 `URL.createObjectURL` 生成文件流，调用 `chrome.downloads.download` 触发浏览器原生下载。
    
## 4. 数据字典 (JSON Schema)

插件在本地存储的数据结构设计如下：

JSON

```
{
  "page_url_string": {
    "title": "网页的 Document Title",
    "updatedAt": 1711425600000,
    "notes": [
      {
        "id": "uuid_or_timestamp",
        "originalText": "用户选中的原始段落文本",
        "llmPrompt": "当时使用的解析指令（如：总结这段话）",
        "aiResponse": "LLM 返回的完整结果",
        "createdAt": 1711425500000
      }
    ]
  }
}
```

## 5. 关键业务流程 (时序简述)

**场景：创建一条新笔记**

1. 用户鼠标悬停在某段落，按下快捷键（如 `Alt + N`）。
2. **Content Script** 提取段落文本，在段落下方注入一个处于“加载中”状态的 Shadow DOM 卡片。
3. **Content Script** 向 **Background Worker** 发送 `PROCESS_TEXT` 消息（携带文本和当前 URL）。
4. **Background Worker** 组装 Prompt，向 LLM API 发起网络请求。
5. **Background Worker** 接收数据流，高频向 **Content Script** 发送 `STREAM_CHUNK` 消息。
6. **Content Script** 接收 Chunk，更新 Shadow DOM 中的文本内容（打字机效果）。
7. 请求结束，**Background Worker** 将完整的笔记数据写入本地 Storage。
