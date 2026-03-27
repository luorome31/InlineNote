// src/pages/background/llmService.ts
/* global fetch, setTimeout */

import type { ErrorCode } from './messageTypes';
import { apiConfig } from './config';
import { SSEParser } from './sseParser';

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
 */
export interface LLMServiceInterface {
  request(params: LLMRequestParams): void;
  abort(): void;
}

/**
 * 打字机延迟（ms）
 * 每个 chunk 推送前等待这么久，制造打字机效果
 */
const CHUNK_DELAY_MS = 40;

/**
 * LLM Service 实现
 * - 组装 OpenAI Chat Completions 格式请求
 * - 解析 SSE 流
 * - 打字机延迟推送
 */
export class LLMService implements LLMServiceInterface {
  // TODO(T005-xxx): Singleton with shared currentRequest means requests from
  // different tabs abort each other. For MVP this is acceptable since users
  // typically work in one tab at a time. Will be addressed with tab-scoped
  // services in future MV3 architecture review.
  private currentRequest: AbortController | null = null;

  request(params: LLMRequestParams): void {
    // 如果已有请求，先中止
    this.abort();

    const { text, url, prompt, onChunk, onEnd, onError } = params;
    this.currentRequest = new AbortController();

    if (apiConfig.debug) {
      console.log('[LLMService] Request started:', {
        textLength: text.length,
        url,
        model: apiConfig.model,
        baseURL: apiConfig.baseURL,
      });
    }

    // 构建 messages
    const userContent = prompt ? `原文：${text}\n\n${prompt}` : `请简洁地解释以下内容：${text}`;

    const messages = [
      { role: 'system' as const, content: apiConfig.systemPrompt },
      { role: 'user' as const, content: userContent },
    ];

    // 构建请求体
    const requestBody = {
      model: apiConfig.model,
      messages,
      stream: true,
      temperature: apiConfig.temperature,
      max_tokens: apiConfig.maxTokens,
    };

    // 发起请求
    this.executeRequest(requestBody, onChunk, onEnd, onError);
  }

  private async executeRequest(
    requestBody: object,
    onChunk: (chunk: string) => void,
    onEnd: (fullResponse: string) => void,
    onError: (error: { code: ErrorCode; message: string }) => void
  ): Promise<void> {
    const controller = this.currentRequest;
    if (!controller) return;

    if (apiConfig.debug) {
      console.log(
        '[LLMService] Sending fetch request to:',
        `${apiConfig.baseURL}/chat/completions`
      );
    }

    try {
      const response = await fetch(`${apiConfig.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiConfig.apiKey}`,
          Accept: 'text/event-stream',
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        console.error('[LLMService] API error:', response.status, response.statusText, errorText);
        onError({
          code: 'API_ERROR',
          message: `API 请求失败: ${response.status} ${response.statusText} - ${errorText}`,
        });
        return;
      }

      if (!response.body) {
        onError({
          code: 'API_ERROR',
          message: '响应体为空',
        });
        return;
      }

      // 解析 SSE 流
      await this.parseSSestream(response.body, controller.signal, onChunk, onEnd, onError);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        // 请求被中止，不触发错误
        return;
      }
      onError({
        code: 'NETWORK_ERROR',
        message: `网络错误: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    } finally {
      if (this.currentRequest === controller) {
        this.currentRequest = null;
      }
    }
  }

  private async parseSSestream(
    body: ReadableStream<Uint8Array>,
    signal: AbortSignal,
    onChunk: (chunk: string) => void,
    onEnd: (fullResponse: string) => void,
    onError: (error: { code: ErrorCode; message: string }) => void
  ): Promise<void> {
    const parser = new SSEParser();
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let fullResponse = '';
    let chunkCount = 0;

    if (apiConfig.debug) {
      console.log('[LLMService] SSE stream started parsing');
    }

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        if (apiConfig.debug) {
          console.log('[LLMService] Raw SSE chunk received:', chunk.slice(0, 100));
        }
        const messages = parser.parse(chunk);

        for (const msg of messages) {
          chunkCount++;
          fullResponse += msg;
          if (apiConfig.debug) {
            console.log('[LLMService] Parsed message chunk:', chunkCount, msg.slice(0, 50));
          }
          // 打字机延迟
          await this.delayChunk(msg, signal, onChunk);
        }
      }

      // 处理剩余 buffer
      const remaining = parser.flush();
      for (const msg of remaining) {
        chunkCount++;
        fullResponse += msg;
        await this.delayChunk(msg, signal, onChunk);
      }

      console.log(
        '[LLMService] SSE stream completed. Total chunks:',
        chunkCount,
        'Full response length:',
        fullResponse.length
      );
      onEnd(fullResponse);
    } catch (error) {
      // AbortError is thrown by reader.read() when request is aborted - silent exit
      if (error instanceof Error && error.name === 'AbortError') {
        return;
      }
      onError({
        code: 'API_ERROR',
        message: `SSE 解析错误: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * 延迟推送单个 chunk（打字机效果）
   * 检查 signal.aborted 以避免在请求被中止后仍推送 chunk
   */
  private delayChunk(
    chunk: string,
    signal: AbortSignal,
    onChunk: (chunk: string) => void
  ): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Check if request was aborted before delivering chunk
        if (signal.aborted) {
          resolve();
          return;
        }
        onChunk(chunk);
        resolve();
      }, CHUNK_DELAY_MS);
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
