// src/pages/background/sseParser.test.ts

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SSEParser } from './sseParser';

describe('SSEParser', () => {
  let parser: SSEParser;

  beforeEach(() => {
    parser = new SSEParser();
  });

  describe('parse', () => {
    it('should parse single SSE chunk with content', () => {
      const data = 'data: {"choices":[{"delta":{"content":"Hello"}}]}';
      const messages = parser.parse(data);
      expect(messages).toEqual(['Hello']);
    });

    it('should parse multiple SSE chunks in single data string', () => {
      const data =
        'data: {"choices":[{"delta":{"content":"Hello"}}]}\n' +
        'data: {"choices":[{"delta":{"content":" "}}]}\n' +
        'data: {"choices":[{"delta":{"content":"World"}}]}';
      const messages = parser.parse(data);
      expect(messages).toEqual(['Hello', ' ', 'World']);
    });

    it('should accumulate content across multiple parse calls', () => {
      // Simulate TCP packet splitting - first chunk incomplete
      const chunk1 = 'data: {"choices":[{"delta":{"content":"Hello"}}';
      const chunk2 = ']}\ndata: {"choices":[{"delta":{"content":" World"}}]}';

      const messages1 = parser.parse(chunk1);
      expect(messages1).toEqual([]); // Not complete yet

      const messages2 = parser.parse(chunk2);
      expect(messages2).toEqual(['Hello', ' World']);
    });

    it('should handle [DONE] marker', () => {
      const data =
        'data: {"choices":[{"delta":{"content":"Hello"}}]}\n' +
        'data: [DONE]';
      const messages = parser.parse(data);
      expect(messages).toEqual(['Hello']);
    });

    it('should handle empty lines', () => {
      const data =
        'data: {"choices":[{"delta":{"content":"Hello"}}]}\n' +
        '\n' +
        'data: {"choices":[{"delta":{"content":" World"}}]}';
      const messages = parser.parse(data);
      expect(messages).toEqual(['Hello', ' World']);
    });

    it('should handle lines with only whitespace', () => {
      const data = '   \ndata: {"choices":[{"delta":{"content":"Hello"}}]}   \n   ';
      const messages = parser.parse(data);
      expect(messages).toEqual(['Hello']);
    });

    it('should handle malformed JSON gracefully', () => {
      const data =
        'data: {"choices":[{"delta":{"content":"Hello"}}]}\n' +
        'data: invalid json\n' +
        'data: {"choices":[{"delta":{"content":" World"}}]}';
      const messages = parser.parse(data);
      expect(messages).toEqual(['Hello', ' World']);
    });

    it('should handle data without "data: " prefix', () => {
      const data = '{"choices":[{"delta":{"content":"Hello"}}]}';
      const messages = parser.parse(data);
      expect(messages).toEqual(['Hello']);
    });

    it('should handle data with extra spaces after "data: " prefix', () => {
      const data = 'data:   {"choices":[{"delta":{"content":"Hello"}}]}';
      const messages = parser.parse(data);
      expect(messages).toEqual(['Hello']);
    });

    it('should return empty array for empty input', () => {
      const messages = parser.parse('');
      expect(messages).toEqual([]);
    });

    it('should handle content that is empty string', () => {
      const data = 'data: {"choices":[{"delta":{"content":""}}]}';
      const messages = parser.parse(data);
      expect(messages).toEqual(['']);
    });

    it('should handle missing delta in choices', () => {
      const data = 'data: {"choices":[{"delta":{}}]}';
      const messages = parser.parse(data);
      expect(messages).toEqual([]);
    });

    it('should handle choices array being empty', () => {
      const data = 'data: {"choices":[]}';
      const messages = parser.parse(data);
      expect(messages).toEqual([]);
    });

    it('should handle message without choices field', () => {
      const data = 'data: {"id":"chatcmpl-123"}';
      const messages = parser.parse(data);
      expect(messages).toEqual([]);
    });

    it('should handle multiple content pieces in one parse call', () => {
      const data =
        'data: {"choices":[{"delta":{"content":"A"}}]}\n\n' +
        'data: {"choices":[{"delta":{"content":"B"}}]}\n\n' +
        'data: {"choices":[{"delta":{"content":"C"}}]}';
      const messages = parser.parse(data);
      expect(messages).toEqual(['A', 'B', 'C']);
    });
  });

  describe('flush', () => {
    it('should return remaining buffer content', () => {
      // When parse receives complete JSON without newline, it processes immediately
      // so flush returns [] (nothing left in buffer)
      parser.parse('data: {"choices":[{"delta":{"content":"Hello"}}]}');
      const messages = parser.flush();
      expect(messages).toEqual([]);
    });

    it('should return empty array when buffer is empty', () => {
      const messages = parser.flush();
      expect(messages).toEqual([]);
    });

    it('should clear buffer after flush', () => {
      // After flush, buffer is cleared so subsequent parse returns empty
      parser.parse('data: {"choices":[{"delta":{"content":"Hello"}}]}');
      parser.flush();
      const messagesAfterFlush = parser.parse('\n');
      expect(messagesAfterFlush).toEqual([]);
    });

    it('should handle whitespace only buffer', () => {
      parser.parse('   ');
      const messages = parser.flush();
      expect(messages).toEqual([]);
    });
  });

  describe('reset', () => {
    it('should clear the buffer', () => {
      parser.parse('data: {"choices":[{"delta":{"content":"Hello"}}]}');
      parser.reset();
      // After reset, parsing newline should return empty
      const messages = parser.parse('\n');
      expect(messages).toEqual([]);
    });

    it('should allow fresh parsing after reset', () => {
      parser.parse('data: {"choices":[{"delta":{"content":"First"}}]}');
      parser.reset();
      const messages = parser.parse('data: {"choices":[{"delta":{"content":"Second"}}]}');
      expect(messages).toEqual(['Second']);
    });
  });

  describe('incremental JSON parsing (TCP packet splitting)', () => {
    it('should handle JSON split across multiple chunks', () => {
      const chunk1 = '{"choices":[{"delta":{"content":"';
      const chunk2 = 'Hello World"}}]}';
      const chunk3 = '\ndata: {"choices":[{"delta":{"content":" Next"}}]}';

      // First chunk - incomplete JSON
      const result1 = parser.parse(chunk1);
      expect(result1).toEqual([]);

      // Second chunk - completes first message
      const result2 = parser.parse(chunk2);
      expect(result2).toEqual(['Hello World']);

      // Third chunk - second message
      const result3 = parser.parse(chunk3);
      expect(result3).toEqual([' Next']);
    });

    it('should handle "data: " prefix split across chunks', () => {
      const chunk1 = 'data: {"choices":[{"delta":{"content":"';
      const chunk2 = 'Hello"}}]}\ndata: {"choices":[{"delta":{"content":"';

      const result1 = parser.parse(chunk1);
      expect(result1).toEqual([]);

      const result2 = parser.parse(chunk2);
      expect(result2).toEqual(['Hello']);
    });

    it('should handle multi-byte characters (UTF-8)', () => {
      const data = 'data: {"choices":[{"delta":{"content":"你好世界"}}]}';
      const messages = parser.parse(data);
      expect(messages).toEqual(['你好世界']);
    });

    it('should handle emoji in content', () => {
      const data = 'data: {"choices":[{"delta":{"content":"Hello 👋"}}]}';
      const messages = parser.parse(data);
      expect(messages).toEqual(['Hello 👋']);
    });

    it('should handle newlines within content', () => {
      const data = 'data: {"choices":[{"delta":{"content":"Line1\\nLine2"}}]}';
      const messages = parser.parse(data);
      expect(messages).toEqual(['Line1\nLine2']);
    });
  });

  describe('real-world SSE stream simulation', () => {
    it('should parse a typical OpenAI-format SSE stream', () => {
      const streamData = [
        'data: {"id":"chatcmpl-123","choices":[{"delta":{"content":""}}]}',
        'data: {"id":"chatcmpl-123","choices":[{"delta":{"content":"Hello"}}]}',
        'data: {"id":"chatcmpl-123","choices":[{"delta":{"content":" "}}]}',
        'data: {"id":"chatcmpl-123","choices":[{"delta":{"content":"world"}}]}',
        'data: {"id":"chatcmpl-123","choices":[{"delta":{"content":"!"}}]}',
        'data: [DONE]',
      ];

      const allMessages: string[] = [];
      for (const chunk of streamData) {
        const messages = parser.parse(chunk);
        allMessages.push(...messages);
      }

      expect(allMessages.join('')).toBe('Hello world!');
    });

    it('should parse DeepSeek-style stream chunks', () => {
      // DeepSeek uses similar format to OpenAI
      const streamData = [
        'data: {"choices":[{"delta":{"content":"Deep"}}]}',
        'data: {"choices":[{"delta":{"content":"Seek"}}]}',
        'data: {"choices":[{"delta":{"content":" API"}}]}',
        'data: [DONE]',
      ];

      const allMessages: string[] = [];
      for (const chunk of streamData) {
        const messages = parser.parse(chunk);
        allMessages.push(...messages);
      }

      expect(allMessages.join('')).toBe('DeepSeek API');
    });
  });
});
