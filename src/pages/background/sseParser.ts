// src/pages/background/sseParser.ts

/**
 * SSE 事件解析器
 * 解析 OpenAI/DeepSeek 格式的 SSE 流
 */
export class SSEParser {
  private buffer: string = '';

  /**
   * 解析 SSE 数据块，返回已完成的完整消息数组
   * OpenAI 格式: data: {"choices":[{"delta":{"content":"xxx"}}]}
   */
  parse(data: string): string[] {
    this.buffer += data;
    const messages: string[] = [];

    // 尝试从 buffer 中提取完整的行（以换行符分隔）
    while (true) {
      const newlineIndex = this.buffer.indexOf('\n');

      if (newlineIndex === -1) {
        // 没有换行符，检查当前 buffer 是否是完整的单行 JSON
        const trimmed = this.buffer.trim();
        if (trimmed && this.isCompleteJSON(trimmed)) {
          // 单行完整数据，直接解析
          const content = this.parseLine(trimmed);
          if (content !== null) messages.push(content);
          this.buffer = '';
        }
        // 否则等待更多数据
        break;
      }

      // 提取一行
      const line = this.buffer.slice(0, newlineIndex);
      this.buffer = this.buffer.slice(newlineIndex + 1);

      const trimmed = line.trim();
      if (!trimmed || trimmed === 'data: [DONE]') continue;

      const content = this.parseLine(trimmed);
      if (content !== null) messages.push(content);
    }

    return messages;
  }

  /**
   * 判断一行是否是完整的 JSON（用于处理无换行符的单行数据）
   */
  private isCompleteJSON(line: string): boolean {
    // 如果是 [DONE] 标记
    if (line === 'data: [DONE]') return true;

    // 移除 "data: " 前缀
    const jsonStr = line.startsWith('data: ') ? line.slice(6) : line;

    // 检查是否是有效的 JSON 且以 } 结尾
    try {
      JSON.parse(jsonStr);
      return jsonStr.trim().endsWith('}');
    } catch {
      return false;
    }
  }

  /**
   * 解析单行 SSE 数据
   */
  private parseLine(trimmed: string): string | null {
    // 移除 "data: " 前缀
    const jsonStr = trimmed.startsWith('data: ')
      ? trimmed.slice(6).trim()
      : trimmed;

    try {
      const parsed = JSON.parse(jsonStr);
      return parsed.choices?.[0]?.delta?.content ?? null;
    } catch {
      return null;
    }
  }

  /**
   * 获取剩余 buffer（流结束时调用）
   * 当数据到达末尾但没有换行符时，强制处理 buffer 中的数据
   */
  flush(): string[] {
    const messages: string[] = [];
    const trimmed = this.buffer.trim();

    if (trimmed && trimmed !== 'data: [DONE]') {
      // 尝试解析缓冲的数据（可能是完整或部分 JSON）
      const content = this.parseLine(trimmed);
      if (content !== null) messages.push(content);
    }

    this.buffer = '';
    return messages;
  }

  reset(): void {
    this.buffer = '';
  }
}
