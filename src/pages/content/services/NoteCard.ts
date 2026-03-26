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
    this.host.style.cssText = 'all: initial; position: absolute;';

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
    `;

    const card = document.createElement('div');
    card.className = 'note-card';
    card.innerHTML = `
      <div class="card-header">
        <span class="logo">InlineNote</span>
        <button class="close-btn">×</button>
      </div>
      <div class="card-body">
        <blockquote class="original-text">${this.escapeHtml(this.options.originalText)}</blockquote>
        <div class="ai-response">等待 AI 回复...</div>
      </div>
    `;

    this.shadow.appendChild(style);
    this.shadow.appendChild(card);

    const closeBtn = this.shadow.querySelector('.close-btn');
    closeBtn?.addEventListener('click', () => {
      this.options.onClose?.();
      this.unmount();
    });
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  private unmount(): void {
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
      aiResponse.innerHTML = html;
    }
  }

  getShadowRoot(): ShadowRoot | null {
    return this.shadow;
  }
}
