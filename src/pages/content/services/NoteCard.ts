export interface NoteCardOptions {
  originalText: string;
  targetElement: HTMLElement;
  onClose?: () => void;
}

export class NoteCard {
  private options: NoteCardOptions;
  private host: HTMLDivElement | null = null;
  private shadow: ShadowRoot | null = null;

  constructor(options: NoteCardOptions) {
    this.options = options;
  }

  mount(): void {
    if (this.host) return;

    this.host = document.createElement('div');
    this.host.className = '__inlinenote_card_host';
    // Use position: relative to keep in-flow after target element
    this.host.style.cssText = 'all: initial; position: relative; display: block;';

    this.options.targetElement.insertAdjacentElement('afterend', this.host);

    this.shadow = this.host.attachShadow({ mode: 'open' });
    this.render();
  }

  private render(): void {
    if (!this.shadow) return;

    const style = document.createElement('style');
    style.textContent = `
      .note-card {
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 14px;
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        color: #e0e0e0;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        min-width: 320px;
        max-width: 480px;
        overflow: hidden;
        margin-top: 8px;
      }
      .card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 16px;
        background: rgba(255, 255, 255, 0.05);
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }
      .logo {
        font-weight: 600;
        color: #ffd700;
      }
      .close-btn {
        background: none;
        border: none;
        color: #888;
        font-size: 20px;
        cursor: pointer;
        padding: 0 4px;
      }
      .close-btn:hover {
        color: #fff;
      }
      .original-text {
        margin: 12px 16px;
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border-left: 3px solid #ffd700;
        border-radius: 0 8px 8px 0;
        font-style: italic;
        color: #b0b0b0;
      }
      .ai-response {
        margin: 0 16px 12px;
        padding: 16px;
        background: rgba(255, 255, 255, 0.03);
        border-radius: 8px;
        min-height: 60px;
        color: #d0d0d0;
      }
      .ai-response.completed {
        opacity: 1;
      }
      .ai-response.error {
        color: #ff6b6b;
        background: rgba(255, 107, 107, 0.1);
        border-radius: 4px;
        padding: 8px;
      }
    `;

    const card = document.createElement('div');
    card.className = 'note-card';

    const header = document.createElement('div');
    header.className = 'card-header';

    const logo = document.createElement('span');
    logo.className = 'logo';
    logo.textContent = 'InlineNote';

    const closeBtn = document.createElement('button');
    closeBtn.className = 'close-btn';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', 'Close note');
    closeBtn.addEventListener('click', () => {
      this.options.onClose?.();
      this.unmount();
    });

    header.appendChild(logo);
    header.appendChild(closeBtn);

    const body = document.createElement('div');
    body.className = 'card-body';

    const originalText = document.createElement('blockquote');
    originalText.className = 'original-text';
    originalText.textContent = this.options.originalText;

    const aiResponse = document.createElement('div');
    aiResponse.className = 'ai-response';
    aiResponse.textContent = '等待 AI 回复...';

    body.appendChild(originalText);
    body.appendChild(aiResponse);

    card.appendChild(header);
    card.appendChild(body);

    this.shadow.appendChild(style);
    this.shadow.appendChild(card);
  }

  unmount(): void {
    if (this.host) {
      this.host.remove();
      this.host = null;
      this.shadow = null;
    }
  }

  updateAIResponse(html: string): void {
    if (!this.shadow) return;
    const aiResponse = this.shadow.querySelector('.ai-response');
    if (aiResponse) {
      // Sanitize HTML: remove script tags and event handlers to prevent XSS
      const sanitized = this.sanitizeHtml(html);
      aiResponse.innerHTML = sanitized;
    }
  }

  private sanitizeHtml(html: string): string {
    // Remove script tags
    let sanitized = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    // Remove event handlers (onclick, onerror, etc.)
    sanitized = sanitized.replace(/\s*on\w+="[^"]*"/gi, '');
    sanitized = sanitized.replace(/\s*on\w+='[^']*'/gi, '');
    sanitized = sanitized.replace(/\s*on\w+=\{[^}]*\}/gi, '');
    return sanitized;
  }

  getShadowRoot(): ShadowRoot | null {
    return this.shadow;
  }

  /**
   * 追加 AI 回复文本（打字机效果）
   */
  appendAIResponse(chunk: string): void {
    if (!this.shadow) return;
    const aiResponse = this.shadow.querySelector('.ai-response');
    if (aiResponse) {
      // 检查是否是占位符文本，如果是则替换（首chunk），否则追加
      const PLACEHOLDER = '等待 AI 回复...';
      if (aiResponse.textContent === PLACEHOLDER) {
        aiResponse.textContent = chunk;
      } else {
        aiResponse.textContent = (aiResponse.textContent || '') + chunk;
      }
    }
  }

  /**
   * 标记 AI 回复完成
   */
  finalizeAIResponse(): void {
    if (!this.shadow) return;
    const aiResponse = this.shadow.querySelector('.ai-response');
    if (aiResponse) {
      aiResponse.classList.add('completed');
    }
  }

  /**
   * 显示错误信息
   */
  showError(message: string): void {
    if (!this.shadow) return;
    const aiResponse = this.shadow.querySelector('.ai-response');
    if (aiResponse) {
      aiResponse.classList.add('error');
      aiResponse.textContent = `错误: ${message}`;
    }
  }
}
