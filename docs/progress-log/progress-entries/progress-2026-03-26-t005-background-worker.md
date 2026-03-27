# Progress Entry: T005 Background Worker 骨架

**Date:** 2026-03-26
**Task:** T005 - Background Worker 骨架
**Status:** DONE

## 完成状态

- [x] 创建 `src/pages/background/index.ts` - Service Worker 入口
- [x] 创建 `src/pages/background/messageTypes.ts` - 消息类型定义
- [x] 创建 `src/pages/background/portManager.ts` - 端口连接管理器
- [x] 创建 `src/pages/background/llmService.ts` - LLM 服务接口骨架
- [x] 创建 `src/pages/background/storageService.ts` - 存储服务接口骨架
- [x] 创建 `src/pages/background/llmService.test.ts` - LLM 服务测试

## 实现的关键功能

### 消息通道架构

- `PortManager` 类管理 Content Script 与 Background 的持久连接
- 支持 `createConnection(tabId)` 创建指定 Tab 的端口连接
- 自动重连机制和连接生命周期管理

### 消息类型定义

- `PortMessage` 联合类型覆盖所有消息方向
- `STREAM_CHUNK` / `STREAM_END` / `STREAM_ERROR` 支持流式响应
- `GET_NOTES` / `SAVE_NOTE` / `DELETE_NOTE` 笔记 CRUD 操作
- `GET_AI_RESPONSE` / `CANCEL_REQUEST` LLM 交互控制

### LLM 服务骨架

- `LLMService` 类提供 `generateResponse()` 接口
- `createStream()` 方法返回 `StreamChunk` 可迭代对象
- 预留 `apiKey` / `baseUrl` / `model` 配置项

### 存储服务骨架

- `StorageService` 类基于 `chrome.storage.local`
- `getNotesByUrl()` / `saveNote()` / `deleteNote()` 基础接口
- URL 维度扁平化存储结构

## 测试结果

```
Test Files: 4 passed (4)
Tests: 35 passed (35)
```

## 后续依赖任务

| Task | Description  | Dependencies |
| ---- | ------------ | ------------ |
| T006 | LLM API 通信 | T005         |
| T008 | 笔记数据模型 | T004, T005   |
| T017 | Firefox 兼容 | T005         |

## 相关文件

```
src/pages/background/
├── index.ts              # Service Worker 入口
├── messageTypes.ts       # 消息类型定义
├── portManager.ts        # 端口连接管理器
├── llmService.ts         # LLM 服务接口 (骨架)
└── storageService.ts     # 存储服务接口 (骨架)
```
