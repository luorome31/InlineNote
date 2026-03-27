# T006+T007 实现进度记录

## 概述

完成 T006（LLM API 通信）和 T007（流式响应处理）。

## 实现内容

### Chunk 1: API 配置与 SSE 解析器

- `src/pages/background/config.ts` - API 配置（baseURL, apiKey, model 等）
- `src/pages/background/sseParser.ts` - SSE 事件解析器
- `src/pages/background/sseParser.test.ts` - 28 个测试用例

### Chunk 2: LLM Service 实现

- `src/pages/background/llmService.ts` - 重写实现 SSE 流式请求 + 40ms 打字机延迟
- `src/pages/background/llmService.test.ts` - 9 个测试用例

### Chunk 3: Content Script 消息监听与 NoteCard 打字机

- `src/pages/content/services/NoteCard.ts` - 新增 appendAIResponse, finalizeAIResponse, showError 方法
- `src/pages/content/index.tsx` - 新增 STREAM_CHUNK/STREAM_END/ERROR 消息监听

## 提交记录

| Commit  | 描述                                                                      |
| ------- | ------------------------------------------------------------------------- |
| e8dfdba | feat(T006): add API config and SSE parser                                 |
| 80bb0aa | feat(T006): implement LLM service with SSE streaming and typewriter delay |
| 010da37 | feat(T007): add NoteCard typewriter methods and message listener          |
| ee4ed53 | fix(T007): address code review issues                                     |

## 测试结果

- 全部测试：75 个通过
- 构建：成功

## 架构决策

1. **API 配置方式**: Hardcode 配置对象（T012 迁移到 chrome.storage）
2. **打字机效果**: Background 推送时自带 40ms 延迟
3. **API 格式**: OpenAI Chat Completions（messages 格式）
