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
