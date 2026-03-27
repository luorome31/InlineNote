# T005: Background Worker 骨架设计

## 概述

建立 Background Worker (Service Worker) 骨架，实现与 Content Script 的消息传递通道、LLM API 请求框架基础。

## 架构决策

| 决策项       | 选择            | 理由                                                                       |
| ------------ | --------------- | -------------------------------------------------------------------------- |
| 消息传递模式 | 统一端口模式    | Content Script 与 Background 建立持久连接，低延迟，适合高频交互            |
| 流式响应架构 | Background 推送 | Background 解析 SSE 流，通过 Port.sendMessage 推送 chunk 至 Content Script |
| 错误处理策略 | 统一错误事件    | Background 通过 Port.sendMessage 发送 ERROR 事件，Content Script 统一展示  |
| 目录结构     | 平铺结构        | 符合 MV3 轻量化原则，按文件名前缀区分功能                                  |

## 系统架构

```
┌─────────────────┐         chrome.runtime.connect          ┌─────────────────┐
│  Content Script │ ─────────────────────────────────────── │ Background SW   │
│  (Tab)          │ ←── Port.postMessage (双向)             │ (Service Worker)│
└─────────────────┘                                         └─────────────────┘
        │                                                          │
        │ STREAM_CHUNK / STREAM_END / ERROR                       │
        │ (Background → Content Script)                           │
        │                                                          │
        │ PROCESS_TEXT / CONNECT                                   │
        │ (Content Script → Background)                           │
        │                                                          │
        ▼                                                          ▼
┌─────────────────┐                                        ┌─────────────────┐
│ NoteCard        │                                        │ LLM API         │
│ (Shadow DOM)    │                                        │ (T006 实现)     │
└─────────────────┘                                        └─────────────────┘
```

## 消息协议

### 消息类型定义

```typescript
// 消息方向
type MessageDirection = 'to-background' | 'to-content';

// 基础消息接口
interface BaseMessage {
  type: string;
  direction: MessageDirection;
}

// 1. 建立连接 (Content Script → Background)
interface ConnectMessage extends BaseMessage {
  type: 'CONNECT';
  direction: 'to-background';
  payload: {
    tabId: number;
    url: string;
  };
}

// 2. 请求 LLM 处理 (Content Script → Background)
interface ProcessTextMessage extends BaseMessage {
  type: 'PROCESS_TEXT';
  direction: 'to-background';
  payload: {
    text: string;
    url: string;
    prompt?: string; // 可选自定义 prompt
  };
}

// 3. 流式响应分片 (Background → Content Script)
interface StreamChunkMessage extends BaseMessage {
  type: 'STREAM_CHUNK';
  direction: 'to-content';
  payload: {
    chunk: string; // 单个 token 或 token 片段
  };
}

// 4. 流式响应结束 (Background → Content Script)
interface StreamEndMessage extends BaseMessage {
  type: 'STREAM_END';
  direction: 'to-content';
  payload: {
    fullResponse: string; // 完整响应，用于存储
  };
}

// 5. 错误通知 (Background → Content Script)
interface ErrorMessage extends BaseMessage {
  type: 'ERROR';
  direction: 'to-content';
  payload: {
    code: string; // 错误码，便于程序处理
    message: string; // 用户友好错误信息
  };
}

// 联合类型
type BackgroundMessage =
  | ConnectMessage
  | ProcessTextMessage
  | StreamChunkMessage
  | StreamEndMessage
  | ErrorMessage;
```

### 错误码规范

| 错误码           | 含义                 |
| ---------------- | -------------------- |
| `NETWORK_ERROR`  | 网络连接失败         |
| `API_ERROR`      | LLM API 返回错误响应 |
| `TIMEOUT`        | 请求超时             |
| `STORAGE_ERROR`  | 存储操作失败         |
| `INVALID_PARAMS` | 参数无效             |

## 目录结构

```
src/pages/background/
├── index.ts              # 入口，注册 chrome.runtime.onConnect 监听
├── messageTypes.ts       # 消息类型定义
├── portManager.ts        # 端口连接管理器（建立/维护/销毁 Port）
├── llmService.ts         # LLM 服务框架（接口定义，T006 填充实现）
└── storageService.ts     # 存储服务接口（T008/T009 填充实现）
```

### 文件职责

| 文件                | 职责                                                              |
| ------------------- | ----------------------------------------------------------------- |
| `index.ts`          | Service Worker 入口，注册 onConnect 监听，初始化 PortManager      |
| `messageTypes.ts`   | 所有消息类型定义                                                  |
| `portManager.ts`    | 管理与各 Tab Content Script 的 Port 连接，提供 send/channels 方法 |
| `llmService.ts`     | LLM 服务接口（request, abort），T006 实现具体 API 调用            |
| `storageService.ts` | 存储服务接口（saveNote, getNotes），T008/T009 实现                |

## 核心 API 设计

### PortManager

```typescript
class PortManager {
  // 根据 tabId 获取对应的 Port
  getPort(tabId: number): chrome.runtime.Port | undefined;

  // 向指定 Tab 的 Content Script 发送消息
  sendToContent(tabId: number, message: BackgroundMessage): void;

  // 处理新的连接请求
  handleConnect(port: chrome.runtime.Port): void;

  // 断开指定 Tab 的连接
  disconnect(tabId: number): void;
}
```

### LLM Service 接口

```typescript
interface LLMService {
  // 发起 LLM 请求（支持流式）
  request(params: {
    text: string;
    prompt?: string;
    onChunk: (chunk: string) => void;
    onEnd: (fullResponse: string) => void;
    onError: (error: { code: string; message: string }) => void;
  }): void;

  // 中止正在进行的请求
  abort(): void;
}
```

### Storage Service 接口

```typescript
interface StorageService {
  // 保存笔记
  saveNote(url: string, note: NoteData): Promise<void>;

  // 获取指定 URL 的所有笔记
  getNotes(url: string): Promise<NoteData[]>;

  // 删除指定笔记
  deleteNote(url: string, noteId: string): Promise<void>;
}
```

## 数据流

### 创建笔记流程

```
1. Content Script: 用户按下 Alt+N，发起 PROCESS_TEXT 消息
   └→ portManager.sendProcessText({ text, url, prompt })

2. Background: 接收消息，调用 llmService.request()
   └→ 向 LLM API 发起请求

3. Background: 接收 SSE 流，解析 chunk
   └→ 多次 portManager.sendStreamChunk({ chunk })

4. Background: 流结束
   └→ portManager.sendStreamEnd({ fullResponse })
   └→ storageService.saveNote() 持久化

5. Content Script: 接收 STREAM_END
   └→ 关闭 loading 状态，显示完整响应
```

## 实现清单

- [ ] 创建 `src/pages/background/messageTypes.ts`
- [ ] 创建 `src/pages/background/portManager.ts`
- [ ] 创建 `src/pages/background/llmService.ts`
- [ ] 创建 `src/pages/background/storageService.ts`
- [ ] 重构 `src/pages/background/index.ts` 为入口
- [ ] 编写单元测试 `portManager.test.ts`
- [ ] 验证测试通过
