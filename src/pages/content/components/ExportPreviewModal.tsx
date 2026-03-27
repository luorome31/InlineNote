// src/pages/content/components/ExportPreviewModal.tsx

import { marked } from 'marked';
import type { NoteData } from '../../background/messageTypes';

// Configure marked
marked.setOptions({
  breaks: true,
});

export interface ExportPreviewModalOptions {
  notes: NoteData[];
  pageUrl: string;
  pageTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export class ExportPreviewModal {
  private options: ExportPreviewModalOptions;
  private host: HTMLDivElement | null = null;
  private shadow: ShadowRoot | null = null;
  private previousFocus: HTMLElement | null = null;
  private confirmButton: HTMLButtonElement | null = null;
  private _theme: 'dark' | 'light' = 'dark';

  constructor(options: ExportPreviewModalOptions, theme: 'dark' | 'light' = 'dark') {
    this.options = options;
    this._theme = theme;
  }

  mount(): void {
    if (this.host) return;

    // Store previous focus for restoration on unmount
    this.previousFocus = document.activeElement as HTMLElement;

    this.host = document.createElement('div');
    this.host.className = '__inlinenote_export_modal_host';
    this.host.style.cssText = 'all: initial; position: fixed; inset: 0; z-index: 2147483647;';

    document.body.appendChild(this.host);
    this.shadow = this.host.attachShadow({ mode: 'open' });
    this.render();

    // Focus the confirm button after mount for accessibility
    if (this.confirmButton) {
      this.confirmButton.focus();
    }
  }

  unmount(): void {
    if (this.host) {
      this.host.remove();
      this.host = null;
      this.shadow = null;
    }
    // Restore previous focus
    if (this.previousFocus) {
      this.previousFocus.focus();
      this.previousFocus = null;
    }
  }

  private render(): void {
    if (!this.shadow) return;

    const style = document.createElement('style');
    style.textContent = `
      .modal-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.6);
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: system-ui, -apple-system, sans-serif;
      }
      .modal-content {
        background: #1a1a2e;
        border-radius: 16px;
        width: 90%;
        max-width: 520px;
        max-height: 85vh;
        overflow: auto;
        box-shadow: 0 24px 48px rgba(0, 0, 0, 0.12), 0 8px 16px rgba(0, 0, 0, 0.08);
      }
      .modal-header {
        padding: 16px 20px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .modal-title {
        color: #ffd700;
        font-size: 16px;
        font-weight: 600;
      }
      .close-btn {
        background: none;
        border: none;
        color: #888;
        font-size: 24px;
        cursor: pointer;
        padding: 0;
        line-height: 1;
      }
      .close-btn:hover { color: #fff; }
      .modal-body {
        padding: 16px 24px;
        max-height: calc(85vh - 140px);
        overflow-y: auto;
      }
      .page-info {
        color: #888;
        font-size: 12px;
        margin-bottom: 12px;
      }
      .note-item {
        background: rgba(255, 255, 255, 0.05);
        border-radius: 8px;
        padding: 12px;
        margin-bottom: 8px;
      }
      .note-item:last-child { margin-bottom: 0; }
      .note-original {
        color: #b0b0b0;
        font-style: italic;
        font-size: 13px;
        margin-bottom: 8px;
        padding-left: 8px;
        border-left: 2px solid #ffd700;
      }
      .note-response {
        color: #d0d0d0;
        font-size: 14px;
      }
      .empty-state {
        color: #888;
        text-align: center;
        padding: 24px;
      }
      .modal-footer {
        padding: 16px 20px;
        border-top: 1px solid rgba(255, 255, 255, 0.1);
        display: flex;
        justify-content: flex-end;
        gap: 12px;
      }
      .btn {
        padding: 8px 20px;
        border-radius: 6px;
        font-size: 14px;
        cursor: pointer;
        border: none;
        transition: opacity 0.2s;
      }
      .btn:hover { opacity: 0.9; }
      .btn-cancel {
        background: rgba(255, 255, 255, 0.1);
        color: #d0d0d0;
      }
      .btn-confirm {
        background: #ffd700;
        color: #1a1a2e;
        font-weight: 600;
      }
    `;

    // Light theme overrides
    if (this._theme === 'light') {
      const lightStyles = `
        .modal-overlay { background: rgba(100, 116, 139, 0.4); backdrop-filter: blur(4px); }
        .modal-content { background: #ffffff; border-radius: 16px; box-shadow: 0 24px 48px rgba(0, 0, 0, 0.12), 0 8px 16px rgba(0, 0, 0, 0.08); }
        .modal-header { border-bottom: 1px solid #f1f5f9; }
        .modal-title { color: #0f172a; }
        .close-btn { color: #94a3af; }
        .close-btn:hover { color: #475569; }
        .modal-body { max-height: calc(85vh - 140px); }
        .note-item { background: #f8fafc; border: 1px solid #e2e8f0; }
        .note-original { color: #475569; border-left-color: #3b82f6; }
        .note-response { color: #334155; }
        .btn-cancel { background: #f1f5f9; color: #475569; }
        .btn-cancel:hover { background: #e2e8f0; }
        .btn-confirm { background: #0f172a; color: #ffffff; }
        .btn-confirm:hover { background: #1e293b; }
      `;
      style.textContent += lightStyles;
    }

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'modal-title');

    const content = document.createElement('div');
    content.className = 'modal-content';

    // Header
    const header = document.createElement('div');
    header.className = 'modal-header';

    const title = document.createElement('span');
    title.className = 'modal-title';
    title.id = 'modal-title';
    title.textContent = '导出笔记预览';

    const closeBtn = document.createElement('button');
    closeBtn.className = 'close-btn';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', '关闭');
    closeBtn.addEventListener('click', () => this.options.onCancel());

    header.appendChild(title);
    header.appendChild(closeBtn);

    // Body
    const body = document.createElement('div');
    body.className = 'modal-body';

    const pageInfo = document.createElement('div');
    pageInfo.className = 'page-info';
    pageInfo.textContent = `${this.options.pageTitle} (${this.options.pageUrl})`;
    body.appendChild(pageInfo);

    if (this.options.notes.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = '当前页面暂无笔记';
      body.appendChild(empty);
    } else {
      this.options.notes.forEach((note) => {
        const item = document.createElement('div');
        item.className = 'note-item';

        const original = document.createElement('div');
        original.className = 'note-original';
        original.textContent =
          note.originalText.length > 100
            ? note.originalText.slice(0, 100) + '...'
            : note.originalText;

        const response = document.createElement('div');
        response.className = 'note-response';
        // Render markdown with truncation check
        const truncatedResponse =
          note.aiResponse.length > 200 ? note.aiResponse.slice(0, 200) + '...' : note.aiResponse;
        const html = marked.parse(truncatedResponse) as string;
        response.innerHTML = this.sanitizeHtml(html);

        item.appendChild(original);
        item.appendChild(response);
        body.appendChild(item);
      });
    }

    // Footer
    const footer = document.createElement('div');
    footer.className = 'modal-footer';

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn btn-cancel';
    cancelBtn.textContent = '取消';
    cancelBtn.addEventListener('click', () => this.options.onCancel());

    const confirmBtn = document.createElement('button');
    confirmBtn.className = 'btn btn-confirm';
    confirmBtn.textContent = '下载 Markdown';
    confirmBtn.addEventListener('click', () => this.options.onConfirm());
    this.confirmButton = confirmBtn;

    footer.appendChild(cancelBtn);
    footer.appendChild(confirmBtn);

    content.appendChild(header);
    content.appendChild(body);
    content.appendChild(footer);
    overlay.appendChild(content);

    this.shadow.appendChild(style);
    this.shadow.appendChild(overlay);
  }

  private sanitizeHtml(html: string): string {
    let sanitized = html;
    // Remove script tags
    sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    // Remove event handlers
    sanitized = sanitized.replace(/\s*on\w+="[^"]*"/gi, '');
    sanitized = sanitized.replace(/\s*on\w+='[^']*'/gi, '');
    // Remove dangerous URLs
    sanitized = sanitized.replace(/href\s*=\s*["']javascript:[^"']*["']/gi, 'href="#"');
    sanitized = sanitized.replace(/src\s*=\s*["']javascript:[^"']*["']/gi, 'src=""');
    // Remove dangerous tags
    sanitized = sanitized.replace(/<iframe[^>]*>[\s\S]*?<\/iframe>/gi, '');
    sanitized = sanitized.replace(/<object[^>]*>[\s\S]*?<\/object>/gi, '');
    sanitized = sanitized.replace(/<form[^>]*>[\s\S]*?<\/form>/gi, '');
    return sanitized;
  }
}
