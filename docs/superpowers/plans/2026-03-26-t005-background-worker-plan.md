# T005: Background Worker 骨架实现计划

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立 Background Worker 骨架，实现与 Content Script 的消息传递通道（统一端口模式）、LLM 服务框架接口、存储服务接口。

**Architecture:** 使用 chrome.runtime.connect 建立持久 Port 连接，按 tabId 管理多路通道。Background 负责解析 SSE 流并推送 chunk，Content Script 负责 UI 更新。

**Tech Stack:** Chrome Extension MV3, TypeScript, Vitest

---

## Chunk 1: 基础类型与消息定义

**Files:**

- Create: `src/pages/background/messageTypes.ts`
- Modify: `src/test/setup.ts` (添加 Port 相关 mock)

- [ ] **Step 1: 创建 `src/pages/background/messageTypes.ts`**

```typescript
// src/pages/background/messageTypes.ts

// 消息方向
export type MessageDirection = 'to-background' | 'to-content';

// 基础消息接口
export interface BaseMessage {
  type: string;
  direction: MessageDirection;
}

// 1. 建立连接 (Content Script → Background)
export interface ConnectMessage extends BaseMessage {
  type: 'CONNECT';
  direction: 'to-background';
  payload: {
    tabId: number;
    url: string;
  };
}

// 2. 请求 LLM 处理 (Content Script → Background)
export interface ProcessTextMessage extends BaseMessage {
  type: 'PROCESS_TEXT';
  direction: 'to-background';
  payload: {
    text: string;
    url: string;
    prompt?: string;
  };
}

// 3. 流式响应分片 (Background → Content Script)
export interface StreamChunkMessage extends BaseMessage {
  type: 'STREAM_CHUNK';
  direction: 'to-content';
  payload: {
    chunk: string;
  };
}

// 4. 流式响应结束 (Background → Content Script)
export interface StreamEndMessage extends BaseMessage {
  type: 'STREAM_END';
  direction: 'to-content';
  payload: {
    fullResponse: string;
  };
}

// 5. 错误通知 (Background → Content Script)
export interface ErrorMessage extends BaseMessage {
  type: 'ERROR';
  direction: 'to-content';
  payload: {
    code: ErrorCode;
    message: string;
  };
}

// 错误码
export type ErrorCode =
  | 'NETWORK_ERROR'
  | 'API_ERROR'
  | 'TIMEOUT'
  | 'STORAGE_ERROR'
  | 'INVALID_PARAMS';

// 联合类型
export type BackgroundMessage =
  | ConnectMessage
  | ProcessTextMessage
  | StreamChunkMessage
  | StreamEndMessage
  | ErrorMessage;

// 笔记数据结构 (参考 project_summary.md)
export interface NoteData {
  id: string;
  originalText: string;
  llmPrompt?: string;
  aiResponse: string;
  createdAt: number;
}

export interface PageNotes {
  title: string;
  updatedAt: number;
  notes: NoteData[];
}
```

- [ ] **Step 2: 更新 `src/test/setup.ts` 添加 Port mock**

```typescript
// 在 chromeMock 中添加
const portMock = {
  postMessage: vi.fn(),
  onMessage: {
    addListener: vi.fn(),
    removeListener: vi.fn(),
  },
  disconnect: vi.fn(),
};

const chromeMock = {
  runtime: {
    id: 'test-extension-id',
    sendMessage: vi.fn(),
    onMessage: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
    onConnect: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
    connect: vi.fn().mockReturnValue(portMock), // 添加 connect mock
  },
  // ... storage, tabs 等保持不变
};

// 将 portMock 也挂到 global
(globalThis as any).portMock = portMock;
```

- [ ] **Step 3: 运行测试验证 (如有现有测试)**

Run: `npm run test:run -- --reporter=verbose 2>&1 | head -50`

- [ ] **Step 4: Commit**

```bash
git add src/pages/background/messageTypes.ts src/test/setup.ts
git commit -m "feat(T005): add background message types and Port mock"
```

---

## Chunk 2: PortManager 实现

**Files:**

- Create: `src/pages/background/portManager.ts`
- Create: `src/pages/background/portManager.test.ts`

- [ ] **Step 1: 创建 `src/pages/background/portManager.ts`**

```typescript
// src/pages/background/portManager.ts

import type { BackgroundMessage } from './messageTypes';

class PortManager {
  // 按 tabId 存储 Port 连接
  private ports: Map<number, chrome.runtime.Port> = new Map();

  // 获取指定 Tab 的 Port
  getPort(tabId: number): chrome.runtime.Port | undefined {
    return this.ports.get(tabId);
  }

  // 检查是否已连接
  isConnected(tabId: number): boolean {
    return this.ports.has(tabId);
  }

  // 向指定 Tab 的 Content Script 发送消息
  sendToContent(tabId: number, message: BackgroundMessage): void {
    const port = this.ports.get(tabId);
    if (!port) {
      console.warn(`[PortManager] No port found for tab ${tabId}`);
      return;
    }
    port.postMessage(message);
  }

  // 处理新的连接请求
  handleConnect(port: chrome.runtime.Port): void {
    const tabId = this.getTabIdFromPort(port);
    if (tabId === null) {
      console.warn('[PortManager] Cannot determine tabId from port');
      return;
    }

    // 如果已存在连接，先断开
    if (this.ports.has(tabId)) {
      const existingPort = this.ports.get(tabId)!;
      try {
        existingPort.disconnect();
      } catch (e) {
        // ignore
      }
    }

    this.ports.set(tabId, port);

    // 监听断开连接
    port.onDisconnect.addListener(() => {
      this.ports.delete(tabId);
      console.log(`[PortManager] Port disconnected for tab ${tabId}`);
    });

    console.log(`[PortManager] Port connected for tab ${tabId}`);
  }

  // 断开指定 Tab 的连接
  disconnect(tabId: number): void {
    const port = this.ports.get(tabId);
    if (port) {
      try {
        port.disconnect();
      } catch (e) {
        // ignore
      }
      this.ports.delete(tabId);
    }
  }

  // 从 Port 对象中提取 tabId
  private getTabIdFromPort(port: chrome.runtime.Port): number | null {
    // port.name 可以用来传递 tabId，或者从 port.sender.tab.id 获取
    if (port.sender?.tab?.id) {
      return port.sender.tab.id;
    }
    // Fallback: 尝试从 port.name 解析
    if (port.name && !isNaN(Number(port.name))) {
      return Number(port.name);
    }
    return null;
  }

  // 获取所有已连接的 tabId
  getConnectedTabs(): number[] {
    return Array.from(this.ports.keys());
  }
}

// 单例导出
export const portManager = new PortManager();
```

- [ ] **Step 2: 创建 `src/pages/background/portManager.test.ts`**

```typescript
// src/pages/background/portManager.test.ts

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { portManager } from './portManager';

// 模拟 chrome.runtime
const mockPort = {
  postMessage: vi.fn(),
  disconnect: vi.fn(),
  sender: { tab: { id: 123 } },
  name: '',
  onMessage: { addListener: vi.fn(), removeListener: vi.fn() },
  onDisconnect: { addListener: vi.fn(), removeListener: vi.fn() },
};

vi.stubGlobal('chrome', {
  runtime: {
    connect: vi.fn().mockReturnValue(mockPort),
    onConnect: { addListener: vi.fn() },
  },
});

describe('PortManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset internal state by clearing ports
    (portManager as any).ports.clear();
  });

  describe('getPort / isConnected', () => {
    it('should return undefined for unknown tabId', () => {
      expect(portManager.getPort(999)).toBeUndefined();
      expect(portManager.isConnected(999)).toBe(false);
    });
  });

  describe('handleConnect', () => {
    it('should register port by tabId from sender.tab', () => {
      const port = { ...mockPort, sender: { tab: { id: 123 } } };
      portManager.handleConnect(port as any);

      expect(portManager.isConnected(123)).toBe(true);
      expect(portManager.getPort(123)).toBe(port);
    });

    it('should register port by tabId from port.name fallback', () => {
      const port = { ...mockPort, sender: {}, name: '456' };
      portManager.handleConnect(port as any);

      expect(portManager.isConnected(456)).toBe(true);
    });

    it('should disconnect existing port before connecting new one', () => {
      const port1 = { ...mockPort, sender: { tab: { id: 789 } }, disconnect: vi.fn() };
      const port2 = { ...mockPort, sender: { tab: { id: 789 } }, disconnect: vi.fn() };

      portManager.handleConnect(port1 as any);
      portManager.handleConnect(port2 as any);

      expect(port1.disconnect).toHaveBeenCalled();
      expect(portManager.getPort(789)).toBe(port2);
    });
  });

  describe('sendToContent', () => {
    it('should post message to correct port', () => {
      const port = { ...mockPort, sender: { tab: { id: 100 } }, postMessage: vi.fn() };
      portManager.handleConnect(port as any);

      const message = {
        type: 'STREAM_CHUNK',
        direction: 'to-content' as const,
        payload: { chunk: 'hello' },
      };
      portManager.sendToContent(100, message);

      expect(port.postMessage).toHaveBeenCalledWith(message);
    });

    it('should warn when no port found for tabId', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const message = {
        type: 'STREAM_CHUNK',
        direction: 'to-content' as const,
        payload: { chunk: 'hello' },
      };
      portManager.sendToContent(999, message);

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('No port found'));
    });
  });

  describe('disconnect', () => {
    it('should disconnect and remove port', () => {
      const port = { ...mockPort, sender: { tab: { id: 200 } }, disconnect: vi.fn() };
      portManager.handleConnect(port as any);

      portManager.disconnect(200);

      expect(port.disconnect).toHaveBeenCalled();
      expect(portManager.isConnected(200)).toBe(false);
    });
  });

  describe('getConnectedTabs', () => {
    it('should return all connected tabIds', () => {
      portManager.handleConnect({ ...mockPort, sender: { tab: { id: 1 } } } as any);
      portManager.handleConnect({ ...mockPort, sender: { tab: { id: 2 } } } as any);

      const tabs = portManager.getConnectedTabs();
      expect(tabs).toContain(1);
      expect(tabs).toContain(2);
      expect(tabs.length).toBe(2);
    });
  });
});
```

- [ ] **Step 3: 运行测试验证**

Run: `npm run test:run -- src/pages/background/portManager.test.ts --reporter=verbose`

- [ ] **Step 4: Commit**

```bash
git add src/pages/background/portManager.ts src/pages/background/portManager.test.ts
git commit -m "feat(T005): add PortManager for connection lifecycle"
```

---

## Chunk 3: LLM Service 接口与 Storage Service 接口

**Files:**

- Create: `src/pages/background/llmService.ts`
- Create: `src/pages/background/storageService.ts`

- [ ] **Step 1: 创建 `src/pages/background/llmService.ts`**

```typescript
// src/pages/background/llmService.ts

import type { ErrorCode } from './messageTypes';

/**
 * LLM 请求参数
 */
export interface LLMRequestParams {
  text: string;
  url: string;
  prompt?: string;
  onChunk: (chunk: string) => void;
  onEnd: (fullResponse: string) => void;
  onError: (error: { code: ErrorCode; message: string }) => void;
}

/**
 * LLM 服务接口
 * T006 将实现具体的 API 调用逻辑
 */
export interface LLMServiceInterface {
  /**
   * 发起 LLM 请求（支持流式）
   * @param params 请求参数
   */
  request(params: LLMRequestParams): void;

  /**
   * 中止正在进行的请求
   */
  abort(): void;
}

/**
 * LLM Service 实现（骨架状态，T006 填充）
 * 目前只做错误回调演示
 */
export class LLMService implements LLMServiceInterface {
  private currentRequest: AbortController | null = null;

  request(params: LLMRequestParams): void {
    // T006 实现: 组装 Prompt，调用 fetch 发起请求
    // 目前只触发错误回调表示未实现
    params.onError({
      code: 'API_ERROR',
      message: 'LLM Service not yet implemented (T006)',
    });
  }

  abort(): void {
    if (this.currentRequest) {
      this.currentRequest.abort();
      this.currentRequest = null;
    }
  }
}

// 单例导出
export const llmService = new LLMService();
```

- [ ] **Step 2: 创建 `src/pages/background/storageService.ts`**

```typescript
// src/pages/background/storageService.ts

import type { NoteData, PageNotes } from './messageTypes';

/**
 * 存储服务接口
 * T008/T009 将实现具体存储逻辑
 */
export interface StorageServiceInterface {
  /**
   * 保存笔记到指定 URL
   */
  saveNote(url: string, note: NoteData): Promise<void>;

  /**
   * 获取指定 URL 的所有笔记
   */
  getNotes(url: string): Promise<NoteData[]>;

  /**
   * 获取指定 URL 的页面信息
   */
  getPageNotes(url: string): Promise<PageNotes | null>;

  /**
   * 删除指定笔记
   */
  deleteNote(url: string, noteId: string): Promise<void>;

  /**
   * 更新页面标题
   */
  updatePageTitle(url: string, title: string): Promise<void>;
}

/**
 * Storage Service 实现（骨架状态，T009 填充）
 */
export class StorageService implements StorageServiceInterfaceInterface {
  async saveNote(url: string, note: NoteData): Promise<void> {
    // T009 实现: 使用 chrome.storage.local 读写
    console.log('[StorageService] saveNote called (not yet implemented):', url, note);
  }

  async getNotes(url: string): Promise<NoteData[]> {
    // T009 实现
    return [];
  }

  async getPageNotes(url: string): Promise<PageNotes | null> {
    // T009 实现
    return null;
  }

  async deleteNote(url: string, noteId: string): Promise<void> {
    // T009 实现
    console.log('[StorageService] deleteNote called (not yet implemented):', url, noteId);
  }

  async updatePageTitle(url: string, title: string): Promise<void> {
    // T009 实现
    console.log('[StorageService] updatePageTitle called (not yet implemented):', url, title);
  }
}

// 单例导出
export const storageService = new StorageService();
```

- [ ] **Step 3: 修正 TypeScript 错误（typo: InterfaceInterface）**

Run: `npm run build:chrome 2>&1 | grep -E "error TS|llmService|storageService"`

- [ ] **Step 4: Commit**

```bash
git add src/pages/background/llmService.ts src/pages/background/storageService.ts
git commit -m "feat(T005): add LLM Service and Storage Service interfaces"
```

---

## Chunk 4: Background 入口与消息处理

**Files:**

- Modify: `src/pages/background/index.ts`

- [ ] **Step 1: 重构 `src/pages/background/index.ts`**

```typescript
// src/pages/background/index.ts

import { portManager } from './portManager';
import { llmService } from './llmService';
import type { ProcessTextMessage, BackgroundMessage } from './messageTypes';

// 注册连接监听
chrome.runtime.onConnect.addListener((port) => {
  console.log('[Background] Port connected:', port.name || port.sender?.tab?.id);
  portManager.handleConnect(port);
});

// 处理来自 Content Script 的消息
chrome.runtime.onMessage.addListener((message: BackgroundMessage, sender, sendResponse) => {
  console.log('[Background] Message received:', message.type);

  // 处理 PROCESS_TEXT 请求
  if (message.type === 'PROCESS_TEXT') {
    const processMsg = message as ProcessTextMessage;
    const tabId = sender.tab?.id;

    if (!tabId) {
      sendResponse({ error: 'No tabId found' });
      return;
    }

    // 调用 LLM Service
    llmService.request({
      text: processMsg.payload.text,
      url: processMsg.payload.url,
      prompt: processMsg.payload.prompt,
      onChunk: (chunk) => {
        portManager.sendToContent(tabId, {
          type: 'STREAM_CHUNK',
          direction: 'to-content',
          payload: { chunk },
        });
      },
      onEnd: (fullResponse) => {
        portManager.sendToContent(tabId, {
          type: 'STREAM_END',
          direction: 'to-content',
          payload: { fullResponse },
        });
      },
      onError: (error) => {
        portManager.sendToContent(tabId, {
          type: 'ERROR',
          direction: 'to-content',
          payload: error,
        });
      },
    });

    sendResponse({ status: 'processing' });
  }

  return true; // 保持消息通道开启
});

console.log('[Background] Service Worker initialized');
```

- [ ] **Step 2: 运行构建验证**

Run: `npm run build:chrome 2>&1 | tail -20`

- [ ] **Step 3: Commit**

```bash
git add src/pages/background/index.ts
git commit -m "feat(T005): wire up Background entry with message handling"
```

---

## Chunk 5: 整体验证

**Files:**

- Verify: 所有新建文件

- [ ] **Step 1: 运行全部测试**

Run: `npm run test:run -- --reporter=verbose 2>&1 | tail -30`

- [ ] **Step 2: 构建验证**

Run: `npm run build:chrome 2>&1 | tail -10`

- [ ] **Step 3: 更新任务状态**

将 `feature-task-list.json` 中 T005 status 改为 `passed`

- [ ] **Step 4: 添加进度记录**

创建 `docs/progress-log/progress-entries/progress-2026-03-26-t005-background-worker.md`

---

**Plan complete and saved to `docs/superpowers/plans/2026-03-26-t005-background-worker-plan.md`. Ready to execute?**
