// src/pages/background/llmService.ts
/* global fetch, setTimeout */

import type { ErrorCode } from './messageTypes';
import type { APIKeyItem, PromptTemplate, StorageSchema } from './storage.types';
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

  /**
   * 获取 provider 默认的 model 和 endpoint
   */
  private getProviderDefaults(provider: string): { model: string; endpoint: string } {
    switch (provider) {
      case 'OpenAI':
        return { model: 'gpt-3.5-turbo', endpoint: '/v1/chat/completions' };
      case 'DeepSeek':
        return { model: 'deepseek-chat', endpoint: '/chat/completions' };
      case 'SiliconFlow':
        return { model: 'deepseek-chat', endpoint: '/v1/chat/completions' };
      case 'TogetherAI':
        return { model: 'meta-llama/Llama-3-70b-chat', endpoint: '/v1/chat/completions' };
      case 'Ollama':
        return { model: 'llama3', endpoint: '/api/chat' };
      case 'Custom':
      default:
        // Custom 需要用户完全配置 model 和 endpoint
        return { model: '', endpoint: '/v1/chat/completions' };
    }
  }

  request(params: LLMRequestParams): void {
    // 如果已有请求，先中止
    this.abort();

    const { text, prompt, onChunk, onEnd, onError } = params;
    this.currentRequest = new AbortController();

    // 从 storage 读取配置
    chrome.storage.local.get(
      ['selectedProvider', 'selectedPromptId', 'apiKeys', 'prompts'],
      (storageResult: Partial<StorageSchema>) => {
        const selectedProvider = storageResult.selectedProvider || 'DeepSeek';
        const selectedPromptId = storageResult.selectedPromptId || 'default-summary';
        const apiKeys = storageResult.apiKeys || [];
        const prompts = storageResult.prompts || [];

        // 根据 selectedProvider 查找对应的 APIKeyItem
        // selectedProvider 可能是 id（新格式）或 provider 名称（旧格式，兼容）
        let apiKeyItem = apiKeys.find((k: APIKeyItem) => k.id === selectedProvider);
        if (!apiKeyItem) {
          // 兼容旧格式：selectedProvider 可能是 provider 名称
          apiKeyItem = apiKeys.find((k: APIKeyItem) => k.provider === selectedProvider);
        }
        // 如果还是找不到，使用第一个配置好的 provider
        if (!apiKeyItem && apiKeys.length > 0) {
          apiKeyItem = apiKeys[0];
        }

        if (!apiKeyItem || !apiKeyItem.url || !apiKeyItem.key) {
          onError({
            code: 'API_ERROR',
            message: `请在设置页面配置 API Key 和 URL`,
          });
          return;
        }

        // 获取 model 和 endpoint（优先使用 APIKeyItem 中的值，否则使用 provider 默认值）
        const defaults = this.getProviderDefaults(apiKeyItem.provider);
        const model = apiKeyItem.model || defaults.model;
        const endpoint = apiKeyItem.endpoint || defaults.endpoint;

        // 根据 selectedPromptId 查找对应的 PromptTemplate
        const promptTemplate = prompts.find((p: PromptTemplate) => p.id === selectedPromptId);

        // 构建 messages
        const userContent = prompt
          ? `原文：${text}\n\n${prompt}`
          : promptTemplate
            ? promptTemplate.content.replace('{{text}}', text)
            : `请简洁地解释以下内容：${text}`;

        const messages = [
          { role: 'system' as const, content: '你是一个专业的助手，请简洁地解释用户提供的内容。' },
          { role: 'user' as const, content: userContent },
        ];

        // 构建请求体
        const requestBody = {
          model,
          messages,
          stream: true,
          temperature: 0.7,
          max_tokens: 1000,
        };

        // 发起请求，使用配置的 URL 和 endpoint
        this.executeRequest(
          apiKeyItem.url,
          apiKeyItem.key,
          endpoint,
          requestBody,
          onChunk,
          onEnd,
          onError
        );
      }
    );
  }

  private async executeRequest(
    baseURL: string,
    apiKey: string,
    endpoint: string,
    requestBody: object,
    onChunk: (chunk: string) => void,
    onEnd: (fullResponse: string) => void,
    onError: (error: { code: ErrorCode; message: string }) => void
  ): Promise<void> {
    const controller = this.currentRequest;
    if (!controller) return;

    try {
      const response = await fetch(`${baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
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

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const messages = parser.parse(chunk);

        for (const msg of messages) {
          chunkCount++;
          fullResponse += msg;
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
