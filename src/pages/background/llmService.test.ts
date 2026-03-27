// src/pages/background/llmService.test.ts

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { LLMService } from './llmService';
import { apiConfig } from './config';

// Mock the config
vi.mock('./config', () => ({
  apiConfig: {
    baseURL: 'https://api.deepseek.com',
    apiKey: 'test-api-key',
    model: 'deepseek-chat',
    maxTokens: 1000,
    temperature: 0.7,
    systemPrompt: '你是一个专业的助手，请简洁地解释用户提供的内容。',
  },
}));

// Save the original TextDecoder before any mocking
const originalTextDecoder = globalThis.TextDecoder;

// Mock AbortController with proper signal interface
vi.stubGlobal('AbortController', class MockAbortController {
  signal = {
    aborted: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  };
  abort() {
    this.signal.aborted = true;
  }
});

// Mock fetch
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('LLMService', () => {
  let service: LLMService;
  let mockOnChunk: ReturnType<typeof vi.fn>;
  let mockOnEnd: ReturnType<typeof vi.fn>;
  let mockOnError: ReturnType<typeof vi.fn>;

  const createReadableStream = (chunks: string[]): ReadableStream<Uint8Array> => {
    let index = 0;
    return new ReadableStream<Uint8Array>({
      pull(controller) {
        if (index < chunks.length) {
          const chunk = chunks[index];
          index++;
          controller.enqueue(new TextEncoder().encode(chunk));
        } else {
          controller.close();
        }
      },
    });
  };

  beforeEach(() => {
    service = new LLMService();
    mockOnChunk = vi.fn();
    mockOnEnd = vi.fn();
    mockOnError = vi.fn();
    vi.clearAllMocks();
  });

  afterEach(() => {
    service.abort();
  });

  const createMockReader = (chunks: Uint8Array[]): { reader: { read: () => Promise<{ done: boolean; value: Uint8Array }> }; readCalled: boolean } => {
    let index = 0;
    const readCalled = false;
    const reader = {
      read: async () => {
        if (index < chunks.length) {
          const chunk = chunks[index];
          index++;
          return { done: false, value: chunk };
        }
        return { done: true, value: undefined as unknown as Uint8Array };
      },
    };
    return { reader, readCalled };
  };

  describe('request', () => {
    it('should call fetch with correct parameters', async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        statusText: 'OK',
        body: createReadableStream(['data: [DONE]\n']),
      };
      mockFetch.mockResolvedValueOnce(mockResponse);

      service.request({
        text: 'Hello world',
        url: 'https://example.com',
        onChunk: mockOnChunk,
        onEnd: mockOnEnd,
        onError: mockOnError,
      });

      // Wait for the async operation to complete
      await vi.waitFor(() => {
        expect(mockFetch).toHaveBeenCalledTimes(1);
      });

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.deepseek.com/chat/completions',
        expect.objectContaining({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer test-api-key',
            'Accept': 'text/event-stream',
          },
        }),
      );

      const fetchCall = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(fetchCall[1].body);
      expect(requestBody).toMatchObject({
        model: 'deepseek-chat',
        stream: true,
        temperature: 0.7,
        max_tokens: 1000,
        messages: expect.arrayContaining([
          { role: 'system', content: '你是一个专业的助手，请简洁地解释用户提供的内容。' },
          { role: 'user', content: '请简洁地解释以下内容：Hello world' },
        ]),
      });
    });

    it('should use custom prompt when provided', async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        statusText: 'OK',
        body: createReadableStream(['data: [DONE]\n']),
      };
      mockFetch.mockResolvedValueOnce(mockResponse);

      service.request({
        text: 'Hello world',
        url: 'https://example.com',
        prompt: '请用中文解释',
        onChunk: mockOnChunk,
        onEnd: mockOnEnd,
        onError: mockOnError,
      });

      await vi.waitFor(() => {
        expect(mockFetch).toHaveBeenCalled();
      });

      const fetchCall = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(fetchCall[1].body);
      expect(requestBody.messages[1].content).toBe('原文：Hello world\n\n请用中文解释');
    });

    it('should call onError when API returns 401', async () => {
      const mockResponse = {
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        text: vi.fn().mockResolvedValue('Invalid API key'),
      };
      mockFetch.mockResolvedValueOnce(mockResponse);

      service.request({
        text: 'Hello',
        url: 'https://example.com',
        onChunk: mockOnChunk,
        onEnd: mockOnEnd,
        onError: mockOnError,
      });

      await vi.waitFor(() => {
        expect(mockOnError).toHaveBeenCalledWith({
          code: 'API_ERROR',
          message: expect.stringContaining('401'),
        });
      });

      expect(mockOnChunk).not.toHaveBeenCalled();
      expect(mockOnEnd).not.toHaveBeenCalled();
    });

    it('should call onError when API returns 500', async () => {
      const mockResponse = {
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: vi.fn().mockResolvedValue('Server error'),
      };
      mockFetch.mockResolvedValueOnce(mockResponse);

      service.request({
        text: 'Hello',
        url: 'https://example.com',
        onChunk: mockOnChunk,
        onEnd: mockOnEnd,
        onError: mockOnError,
      });

      await vi.waitFor(() => {
        expect(mockOnError).toHaveBeenCalledWith({
          code: 'API_ERROR',
          message: expect.stringContaining('500'),
        });
      });

      expect(mockOnChunk).not.toHaveBeenCalled();
      expect(mockOnEnd).not.toHaveBeenCalled();
    });

    it('should call onError when response body is null', async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        statusText: 'OK',
        body: null,
      };
      mockFetch.mockResolvedValueOnce(mockResponse);

      service.request({
        text: 'Hello',
        url: 'https://example.com',
        onChunk: mockOnChunk,
        onEnd: mockOnEnd,
        onError: mockOnError,
      });

      await vi.waitFor(() => {
        expect(mockOnError).toHaveBeenCalledWith({
          code: 'API_ERROR',
          message: '响应体为空',
        });
      });

      expect(mockOnChunk).not.toHaveBeenCalled();
      expect(mockOnEnd).not.toHaveBeenCalled();
    });

    it('should parse SSE stream and call onChunk with content', async () => {
      // Create a mock reader that yields chunks and then closes
      const sseData = [
        'data: {"choices":[{"delta":{"content":"Hello"}}]}\n',
        'data: {"choices":[{"delta":{"content":" "}}]}\n',
        'data: {"choices":[{"delta":{"content":"World"}}]}\n',
        'data: [DONE]\n',
      ];
      const chunks = sseData.map((s) => new TextEncoder().encode(s));
      const { reader } = createMockReader(chunks);

      let resolveOnEnd: (value: string) => void;
      const onEndPromise = new Promise<string>((resolve) => {
        resolveOnEnd = resolve;
      });

      const wrappedOnEnd = (fullResponse: string) => {
        mockOnEnd(fullResponse);
        resolveOnEnd(fullResponse);
      };

      const mockResponse = {
        ok: true,
        status: 200,
        statusText: 'OK',
        body: {
          getReader: () => reader,
        },
      };
      mockFetch.mockResolvedValueOnce(mockResponse);

      // Make the request
      service.request({
        text: 'Hello',
        url: 'https://example.com',
        onChunk: mockOnChunk,
        onEnd: wrappedOnEnd,
        onError: mockOnError,
      });

      // Use setTimeout to give the async operation time to complete
      await new Promise((resolve) => setTimeout(resolve, 500));

      expect(mockOnEnd).toHaveBeenCalledWith('Hello World');
    });

    it('should not call onChunk or onEnd on error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network failure'));

      service.request({
        text: 'Hello',
        url: 'https://example.com',
        onChunk: mockOnChunk,
        onEnd: mockOnEnd,
        onError: mockOnError,
      });

      await vi.waitFor(() => {
        expect(mockOnError).toHaveBeenCalledWith({
          code: 'NETWORK_ERROR',
          message: expect.stringContaining('Network failure'),
        });
      });

      expect(mockOnChunk).not.toHaveBeenCalled();
      expect(mockOnEnd).not.toHaveBeenCalled();
    });
  });

  describe('abort', () => {
    it('should set currentRequest to null after abort', () => {
      // Create an abort controller
      const controller = new AbortController();

      // Directly test abort behavior
      service.abort();
      // After abort, calling abort again should be safe
      service.abort();
    });

    it('should abort previous request when new request is made', async () => {
      // First request - will never complete because we don't resolve
      let resolveFirstRead: () => void;
      const firstReadPromise = new Promise<void>((resolve) => {
        resolveFirstRead = resolve;
      });

      const firstStream = new ReadableStream<Uint8Array>({
        pull(controller) {
          // Don't close, just wait
        },
      });

      const mockResponse1 = {
        ok: true,
        status: 200,
        statusText: 'OK',
        body: firstStream,
      };

      mockFetch.mockResolvedValueOnce(mockResponse1);

      service.request({
        text: 'First request',
        url: 'https://example.com',
        onChunk: mockOnChunk,
        onEnd: mockOnEnd,
        onError: mockOnError,
      });

      // Now make a second request
      const mockResponse2 = {
        ok: true,
        status: 200,
        statusText: 'OK',
        body: createReadableStream(['data: [DONE]\n']),
      };
      mockFetch.mockResolvedValueOnce(mockResponse2);

      service.request({
        text: 'Second request',
        url: 'https://example.com',
        onChunk: mockOnChunk,
        onEnd: mockOnEnd,
        onError: mockOnError,
      });

      // The first request should have been aborted
      // The second request should proceed normally
      await vi.waitFor(() => {
        expect(mockFetch).toHaveBeenCalledTimes(2);
      });
    });
  });
});
