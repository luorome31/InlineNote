# T006+T007: LLM API 通信与流式响应

## 概述

实现 LLM API 通信（SSE 流式）和打字机渲染效果。Background 解析 SSE 并通过 `chrome.tabs.sendMessage` 推送 chunk，Content Script 的 NoteCard 负责打字机效果。

## 架构决策

| 决策项       | 选择                              | 理由                                          |
| ------------ | --------------------------------- | --------------------------------------------- |
| API 配置方式 | Hardcode 配置对象                 | 快速验证流程，后续 T012 迁移到 chrome.storage |
| 打字机效果   | Background 推送时自带延迟         | Content Script 只负责 append text，职责单一   |
| API 格式     | OpenAI Chat Completions           | 兼容 GPT/DeepSeek/Ollama，统一 messages 格式  |
| SSE 解析     | Background fetch + ReadableStream | MV3 Service Worker 标准模式                   |

## 系统架构

```
┌─────────────────┐     PROCESS_TEXT      ┌─────────────────┐
│  Content Script │ ────────────────────→ │ Background SW   │
│  (Tab)          │ ←── STREAM_CHUNK x N  │ (Service Worker)│
└─────────────────┘ ←── STREAM_END        └────────┬────────┘
                                                   │
                                                   │ fetch + SSE
                                                   ▼
                                            ┌─────────────────┐
                                            │ LLM API Server  │
                                            │ (OpenAI Format) │
                                            └─────────────────┘
```

## 数据流

### 创建笔记流程

```
1. Content Script: 用户按下 Alt+N，发起 PROCESS_TEXT 消息
   └→ chrome.runtime.sendMessage({ type: 'PROCESS_TEXT', payload: { text, url, prompt } })

2. Background: 接收消息，调用 llmService.request()
   └→ 组装 Prompt，构建 OpenAI messages 格式
   └→ fetch POST 请求，Accept: text/event-stream
   └→ 解析 SSE 流，逐 chunk 调用 onChunk

3. Background: onChunk 回调中实现打字机延迟
   └→ setTimeout延迟推送（每 chunk 延迟 30-50ms）
   └→ portManager.sendToContent(tabId, { type: 'STREAM_CHUNK', payload: { chunk } })

4. Background: 流结束
   └→ portManager.sendToContent(tabId, { type: 'STREAM_END', payload: { fullResponse } })

5. Content Script: 接收 STREAM_CHUNK
   └→ NoteCard.appendAIResponse(chunk) // 追加文本

6. Content Script: 接收 STREAM_END
   └→ NoteCard.finalizeAIResponse() // 结束打字状态
```

## 文件结构

```
src/pages/background/
├── config.ts              # API 配置（URL、model、API key）
├── llmService.ts          # LLM 请求实现（SSE 解析、打字机延迟）
└── index.ts              # 入口（已存在，消息监听）

src/pages/content/
├── index.tsx             # 消息监听（新增 STREAM_CHUNK/STREAM_END）
├── services/
│   └── NoteCard.ts       # appendAIResponse 方法（新增打字机追加）
```

## API 配置格式

```typescript
// src/pages/background/config.ts
export const apiConfig = {
  baseURL: 'https://api.deepseek.com', // 或 OpenAI/Ollama 地址
  apiKey: 'sk-xxxxx',
  model: 'deepseek-chat',
  maxTokens: 1000,
  temperature: 0.7,
};
```

## LLM Request Body（OpenAI Chat Completions）

```json
{
  "model": "deepseek-chat",
  "messages": [
    { "role": "system", "content": "你是一个专业的助手..." },
    { "role": "user", "content": "原文：{text}\n\n请解释以上内容" }
  ],
  "stream": true,
  "temperature": 0.7,
  "max_tokens": 1000
}
```

## SSE 事件解析

SSE 事件格式（OpenAI/DeepSeek）：

```
data: {"choices":[{"delta":{"content":"你好"}}]}
data: {"choices":[{"delta":{"content":"，世界"}}]}
data: [DONE]
```

解析策略：

1. 按 `data:` 行分割
2. 跳过 `[DONE]` 或空行
3. JSON.parse 提取 `choices[0].delta.content`

## 打字机延迟策略

```typescript
// 每个 chunk 推送前延迟
const CHUNK_DELAY_MS = 40;

function createChunkDelayIterator(chunks: string[], onChunk: (chunk: string) => void) {
  let index = 0;
  function pushNext() {
    if (index < chunks.length) {
      onChunk(chunks[index]);
      index++;
      setTimeout(pushNext, CHUNK_DELAY_MS);
    }
  }
  pushNext();
}
```

## 错误处理

| 场景            | 处理方式                                                     |
| --------------- | ------------------------------------------------------------ |
| 网络错误        | onError({ code: 'NETWORK_ERROR', message: '网络请求失败' })  |
| API 返回错误    | 解析错误响应，调用 onError({ code: 'API_ERROR', message })   |
| SSE 解析失败    | 调用 onError({ code: 'API_ERROR', message: 'SSE 解析失败' }) |
| AbortController | 用户取消时 this.currentRequest.abort()                       |

## Content Script 消息监听

```typescript
// index.tsx 新增
chrome.runtime.onMessage.addListener((message: BackgroundMessage) => {
  if (message.type === 'STREAM_CHUNK') {
    noteCard.appendAIResponse(message.payload.chunk);
  } else if (message.type === 'STREAM_END') {
    noteCard.finalizeAIResponse();
  } else if (message.type === 'ERROR') {
    noteCard.showError(message.payload.message);
  }
});
```

## NoteCard 打字机方法

```typescript
// services/NoteCard.ts 新增
appendAIResponse(chunk: string): void {
  // 追加文本到 .ai-response
}

finalizeAIResponse(): void {
  // 结束打字状态
}

showError(message: string): void {
  // 显示错误信息
}
```
