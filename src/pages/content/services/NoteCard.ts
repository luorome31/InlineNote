import { marked } from 'marked';
import { sanitizeHtml } from './sanitizeHtml';

// Configure marked
marked.setOptions({
  breaks: true, // Convert line breaks to <br>
});

export interface NoteCardOptions {
  id: string;
  originalText: string;
  targetElement: HTMLElement;
  rect?: { width: number };
  onClose?: (id: string) => void;
}

export class NoteCard {
  private options: NoteCardOptions;
  private host: HTMLDivElement | null = null;
  private shadow: ShadowRoot | null = null;
  private _collapsed: boolean = false;
  private _aiBuffer: string = ''; // Buffer to accumulate full markdown text (for export)
  private _displayBuffer: string = ''; // Buffer for filtered display content
  private _inThinkBlock: boolean = false; // State machine: currently inside <think> block
  private _streaming: boolean = false; // Track if currently streaming
  private _renderScheduled: boolean = false; // Track if render is scheduled
  private _showThinkContent: boolean = false; // Cached setting for filtering (default: false = hide think)
  private _initialized: boolean = false; // Whether setting has been loaded
  private _tagBuffer: string = ''; // Partial tag buffer for cross-chunk tag detection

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

    // Calculate dynamic width from rect if provided
    const rectWidth = this.options.rect?.width;
    const minWidth = Math.max(200, rectWidth || 0);
    const maxWidth = Math.min(600, rectWidth || 420);
    const cardWidth = rectWidth ? `${Math.min(Math.max(rectWidth, minWidth), maxWidth)}px` : '100%';

    const style = document.createElement('style');
    style.textContent = `
      .note-card {
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 14px;
        background: transparent;
        color: #333;
        border: 1px solid rgba(0, 0, 0, 0.12);
        border-radius: 8px;
        box-shadow: none;
        width: ${cardWidth};
        min-width: 200px;
        max-width: 600px;
        overflow: hidden;
        margin-top: 8px;
        box-sizing: border-box;
      }
      @media (prefers-color-scheme: dark) {
        .note-card {
          color: #e0e0e0;
          border-color: rgba(255, 255, 255, 0.15);
        }
        .ai-response code, .ai-response pre {
          background: rgba(255, 255, 255, 0.1);
        }
        .toggle-btn, .close-btn {
          color: #888;
        }
        .toggle-btn:hover, .close-btn:hover {
          color: #ccc;
          background: rgba(255, 255, 255, 0.1);
        }
        .card-header {
          border-bottom-color: rgba(255, 255, 255, 0.1);
        }
      }
      .card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 4px 8px;
        min-height: 28px;
        border-bottom: 1px solid rgba(0, 0, 0, 0.08);
      }
      .toggle-btn,
      .close-btn {
        background: none;
        border: none;
        color: #bbb;
        font-size: 14px;
        cursor: pointer;
        padding: 4px 8px;
        border-radius: 4px;
        transition: color 150ms, background 150ms;
        line-height: 1;
      }
      .toggle-btn:hover,
      .close-btn:hover {
        color: #666;
        background: rgba(0, 0, 0, 0.06);
      }
      .ai-response {
        margin: 0;
        padding: 12px;
        font-size: 14px;
        line-height: 1.6;
        color: inherit;
      }
      .ai-response.loading .loading-dots {
        display: inline-block;
        margin-left: 8px;
      }
      .ai-response.loading .loading-dots span {
        color: #999;
        animation: loading-dots 1.4s infinite;
      }
      .ai-response.loading .loading-dots span:nth-child(1) { animation-delay: 0s; }
      .ai-response.loading .loading-dots span:nth-child(2) { animation-delay: 0.2s; }
      .ai-response.loading .loading-dots span:nth-child(3) { animation-delay: 0.4s; }
      @keyframes loading-dots {
        0%, 100% { opacity: 0.3; }
        50% { opacity: 1; }
      }
      .ai-response h1, .ai-response h2, .ai-response h3 {
        font-size: 14px; font-weight: 600; margin: 8px 0 4px;
      }
      .ai-response p { margin: 4px 0; }
      .ai-response code {
        background: rgba(0, 0, 0, 0.06); padding: 1px 4px; border-radius: 3px; font-size: 13px;
      }
      .ai-response pre {
        background: rgba(0, 0, 0, 0.06); padding: 8px; border-radius: 4px; overflow-x: auto; font-size: 12px;
      }
      .note-card.collapsed .card-body { display: none; }
      .ai-response:empty::after { content: ''; }
      .ai-response.error {
        color: #b00020;
        background: rgba(176, 0, 32, 0.08);
        border-radius: 4px;
        padding: 8px;
      }
      @media (prefers-color-scheme: dark) {
        .ai-response.error {
          color: #ff6b6b;
          background: rgba(255, 107, 107, 0.15);
        }
      }
    `;

    const card = document.createElement('div');
    card.className = 'note-card';

    const header = document.createElement('div');
    header.className = 'card-header';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'toggle-btn';
    toggleBtn.textContent = '▾';
    toggleBtn.setAttribute('aria-label', 'Toggle collapse');
    toggleBtn.setAttribute('aria-expanded', 'true');
    toggleBtn.addEventListener('click', () => {
      this.toggleCollapse();
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'close-btn';
    closeBtn.textContent = '✕';
    closeBtn.setAttribute('aria-label', 'Close note');
    closeBtn.addEventListener('click', () => {
      this.options.onClose?.(this.options.id);
      this.unmount();
    });

    header.appendChild(toggleBtn);
    header.appendChild(closeBtn);

    const body = document.createElement('div');
    body.className = 'card-body';

    const aiResponse = document.createElement('div');
    aiResponse.className = 'ai-response loading';

    // Add loading dots
    const loadingDots = document.createElement('span');
    loadingDots.className = 'loading-dots';
    loadingDots.innerHTML = '<span>○</span><span>○</span><span>○</span>';
    aiResponse.appendChild(loadingDots);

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

  toggleCollapse(): void {
    if (!this.shadow) return;
    this._collapsed = !this._collapsed;
    const noteCard = this.shadow.querySelector('.note-card');
    if (noteCard) {
      if (this._collapsed) {
        noteCard.classList.add('collapsed');
      } else {
        noteCard.classList.remove('collapsed');
      }
    }
    const toggleBtn = this.shadow.querySelector('.toggle-btn');
    if (toggleBtn) {
      toggleBtn.textContent = this._collapsed ? '▴' : '▾';
      toggleBtn.setAttribute('aria-expanded', String(!this._collapsed));
    }
  }

  isCollapsed(): boolean {
    return this._collapsed;
  }

  updateAIResponse(markdown: string): void {
    if (!this.shadow) return;
    const aiResponse = this.shadow.querySelector('.ai-response');
    if (aiResponse) {
      // Parse markdown to HTML
      this._aiBuffer = markdown;
      const html = marked.parse(markdown) as string;
      aiResponse.innerHTML = sanitizeHtml(html);
    }
  }

  getShadowRoot(): ShadowRoot | null {
    return this.shadow;
  }

  /**
   * 追加 AI 回复文本（markdown 渲染，节流优化性能）
   * Implements state machine to filter <think> and </think> tags when showThinkContent is false
   */
  appendAIResponse(chunk: string): void {
    if (!this.shadow) return;

    // Initialize showThinkContent setting on first chunk
    if (!this._initialized) {
      this._initialized = true;
      chrome.storage.local.get(['showThinkContent'], (result: { showThinkContent?: boolean }) => {
        const newValue = result.showThinkContent !== false; // Default to true (show think)
        if (this._aiBuffer) {
          if (!this._showThinkContent && newValue) {
            // Was hiding, now showing - copy full buffer to display
            this._displayBuffer = this._aiBuffer;
            const aiResponseEl = this.shadow?.querySelector('.ai-response');
            if (aiResponseEl) {
              const html = marked.parse(this._displayBuffer) as string;
              aiResponseEl.innerHTML = sanitizeHtml(html);
            }
          } else if (this._showThinkContent && !newValue) {
            // Was showing, now hiding - filter buffer
            this.reprocessBufferForThinkFilter();
          }
        }
        this._showThinkContent = newValue;
      });
    }

    const aiResponse = this.shadow.querySelector('.ai-response');
    if (aiResponse) {
      // Add to full buffer (for export)
      this._aiBuffer += chunk;

      // State machine: filter think blocks from display buffer
      // Only filter if showThinkContent is false
      if (!this._showThinkContent) {
        for (const char of chunk) {
          // Add to tag buffer for partial tag detection
          this._tagBuffer += char;

          // Limit tag buffer size to max tag length (8 for </think>)
          if (this._tagBuffer.length > 8) {
            this._tagBuffer = this._tagBuffer.slice(-8);
          }

          // Check if we've completed a <think> tag
          if (!this._inThinkBlock && this._tagBuffer.endsWith('<think>')) {
            this._inThinkBlock = true;
            // Clear the tag buffer (we consumed the tag characters)
            this._tagBuffer = '';
            continue;
          }

          // Check if we've completed a </think> tag
          if (this._inThinkBlock && this._tagBuffer.endsWith('</think>')) {
            this._inThinkBlock = false;
            // Clear the tag buffer (we consumed the tag characters)
            this._tagBuffer = '';
            continue;
          }

          // If we're inside a think block, skip adding to display buffer
          if (this._inThinkBlock) {
            continue;
          }

          // Otherwise, add character to display buffer
          this._displayBuffer += char;
        }
      } else {
        // showThinkContent is true: no filtering, display buffer equals full buffer
        this._displayBuffer = this._aiBuffer;
      }

      this._streaming = true;
      // Remove loading class once we have content
      aiResponse.classList.remove('loading');

      // Throttle renders using requestAnimationFrame to avoid O(n²)
      if (!this._renderScheduled) {
        this._renderScheduled = true;
        const scheduleRender = () => {
          if (this._streaming) {
            // Use display buffer for rendering (filtered or full based on setting)
            const bufferToRender = this._showThinkContent ? this._aiBuffer : this._displayBuffer;
            if (bufferToRender) {
              let html = marked.parse(bufferToRender) as string;
              // Post-process: remove any remaining think tags from HTML output
              // This handles cases where markdown parser doesn't fully consume the tags
              if (!this._showThinkContent) {
                html = html.replace(/<think[^>]*>[\s\S]*?<\/think>/gi, '');
                html = html.replace(/<cognition[^>]*>[\s\S]*?<\/cognition>/gi, '');
              }
              aiResponse.innerHTML = sanitizeHtml(html);
            }
          }
          this._renderScheduled = false;
        };
        if (typeof window.requestAnimationFrame === 'function') {
          window.requestAnimationFrame(scheduleRender);
        } else {
          // Fallback for environments without requestAnimationFrame (e.g., jsdom)
          window.setTimeout(scheduleRender, 0);
        }
      }
    }
  }

  /**
   * 标记 AI 回复完成（渲染最终markdown）
   */
  finalizeAIResponse(): void {
    if (!this.shadow) return;
    const aiResponse = this.shadow.querySelector('.ai-response');
    if (aiResponse) {
      aiResponse.classList.remove('loading');
      aiResponse.classList.add('completed');
      this._streaming = false;
      // Final render with markdown parsing - use appropriate buffer
      const bufferToRender = this._showThinkContent ? this._aiBuffer : this._displayBuffer;
      if (bufferToRender) {
        let html = marked.parse(bufferToRender) as string;
        // Post-process: remove any remaining think tags from HTML output
        if (!this._showThinkContent) {
          html = html.replace(/<think[^>]*>[\s\S]*?<\/think>/gi, '');
          html = html.replace(/<cognition[^>]*>[\s\S]*?<\/cognition>/gi, '');
        }
        aiResponse.innerHTML = sanitizeHtml(html);
      }
      // Note: _aiBuffer is NOT cleared here because it's used for export
      // The caller (content script) retrieves content via getAIResponse() before calling finalize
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

  /**
   * 获取原始文本
   */
  getOriginalText(): string {
    return this.options.originalText;
  }

  /**
   * 获取笔记 ID
   */
  getId(): string {
    return this.options.id;
  }

  /**
   * 获取 AI 回复文本
   */
  getAIResponse(): string {
    return this._aiBuffer;
  }

  /**
   * Reprocess the AI buffer to apply think block filtering retroactively
   * Called when showThinkContent setting changes from true to false
   */
  private reprocessBufferForThinkFilter(): void {
    this._displayBuffer = '';
    this._inThinkBlock = false;
    this._tagBuffer = '';

    // Process the full AI buffer through the state machine
    for (const char of this._aiBuffer) {
      this._tagBuffer += char;

      // Limit tag buffer size
      if (this._tagBuffer.length > 8) {
        this._tagBuffer = this._tagBuffer.slice(-8);
      }

      // Check if we've entered a think block
      if (!this._inThinkBlock && this._tagBuffer.endsWith('<think>')) {
        this._inThinkBlock = true;
        this._tagBuffer = '';
        continue;
      }

      // Check if we've exited a think block
      if (this._inThinkBlock && this._tagBuffer.endsWith('</think>')) {
        this._inThinkBlock = false;
        this._tagBuffer = '';
        continue;
      }

      // If we're inside a think block, skip adding to display buffer
      if (this._inThinkBlock) {
        continue;
      }

      // Otherwise, add character to display buffer
      this._displayBuffer += char;
    }

    // Re-render with filtered content
    const aiResponseEl = this.shadow?.querySelector('.ai-response');
    if (aiResponseEl && this._displayBuffer) {
      let html = marked.parse(this._displayBuffer) as string;
      // Post-process: remove any remaining think tags from HTML output
      html = html.replace(/<think[^>]*>[\s\S]*?<\/think>/gi, '');
      html = html.replace(/<cognition[^>]*>[\s\S]*?<\/cognition>/gi, '');
      aiResponseEl.innerHTML = sanitizeHtml(html);
    }
  }
}
