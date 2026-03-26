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
   */
  request(params: LLMRequestParams): void;

  /**
   * 中止正在进行的请求
   */
  abort(): void;
}

/**
 * LLM Service 实现（骨架状态，T006 填充）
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
