# Background 消息发送方式不匹配：Port vs sendMessage

## 问题描述

Content Script 通过 `chrome.runtime.sendMessage` 发送 `PROCESS_TEXT` 消息到 Background，Background 成功接收并调用 LLM API。SSE 流式响应也正常解析，但在发送 `STREAM_CHUNK` 到 Content Script 时失败。

日志显示：
```
[PortManager] No port found for tab 785843094
sendToContent @ portManager.ts:21
```

**根本原因：** Background 使用 `portManager.sendToContent()` 发送消息，该方法依赖 Port 连接。但 Content Script 发送消息时并没有建立 Port 连接，而是直接使用 `chrome.runtime.sendMessage`。

Content Script 和 Background 之间存在两种通信方式：
1. **Port 连接** (`chrome.runtime.connect` + `Port.postMessage`) - 持久连接
2. **Message API** (`chrome.runtime.sendMessage`) - 单次请求

当前代码混用了两种方式，导致消息无法送达。

## 解决方案

将 Background 的响应发送方式从 Port 改为 `chrome.tabs.sendMessage`，与 Content Script 的消息发送方式保持一致。

**修改文件：** `src/pages/background/index.ts`

```typescript
// 修改前（使用 Port）
portManager.sendToContent(tabId, {
  type: 'STREAM_CHUNK',
  direction: 'to-content',
  payload: { chunk },
});

// 修改后（使用 tabs.sendMessage）
chrome.tabs.sendMessage(tabId, {
  type: 'STREAM_CHUNK',
  direction: 'to-content',
  payload: { chunk },
}).catch((err) => console.error('[Background] Failed to send STREAM_CHUNK:', err));
```

## 关键代码

```typescript
// Background/index.ts - 发送 STREAM_CHUNK
onChunk: (chunk) => {
  chrome.tabs.sendMessage(tabId, {
    type: 'STREAM_CHUNK',
    direction: 'to-content',
    payload: { chunk },
  }).catch((err) => console.error('[Background] Failed to send STREAM_CHUNK:', err));
},

// Background/index.ts - 发送 STREAM_END
onEnd: (fullResponse) => {
  chrome.tabs.sendMessage(tabId, {
    type: 'STREAM_END',
    direction: 'to-content',
    payload: { fullResponse },
  }).catch((err) => console.error('[Background] Failed to send STREAM_END:', err));
},

// Background/index.ts - 发送 ERROR
onError: (error) => {
  chrome.tabs.sendMessage(tabId, {
    type: 'ERROR',
    direction: 'to-content',
    payload: error,
  }).catch((err) => console.error('[Background] Failed to send ERROR:', err));
},
```

## 经验总结

**Chrome Extension MV3 中 Content Script 与 Background 的通信方式必须统一。** Port 连接适合需要双向、低延迟通信的场景（如 T005 的统一端口模式设计），但如果 Content Script 只用 sendMessage，Background 也必须用 sendMessage/tabs.sendMessage 回应。
