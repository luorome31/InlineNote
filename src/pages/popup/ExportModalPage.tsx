// src/pages/popup/ExportModalPage.tsx

import { marked } from 'marked';
import type { NoteData } from '@pages/background/messageTypes';

marked.setOptions({
  breaks: true,
});

// Get notes from URL params
const urlParams = new URLSearchParams(window.location.search);
const notesData = urlParams.get('notes');
const pageTitle = urlParams.get('title') || 'Notes';
const notes: NoteData[] = notesData ? JSON.parse(decodeURIComponent(notesData)) : [];

function sanitizeHtml(html: string): string {
  let sanitized = html;
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  sanitized = sanitized.replace(/\s*on\w+="[^"]*"/gi, '');
  sanitized = sanitized.replace(/\s*on\w+='[^']*'/gi, '');
  sanitized = sanitized.replace(/href\s*=\s*["']javascript:[^"']*["']/gi, 'href="#"');
  sanitized = sanitized.replace(/<iframe[^>]*>[\s\S]*?<\/iframe>/gi, '');
  sanitized = sanitized.replace(/<object[^>]*>[\s\S]*?<\/object>/gi, '');
  sanitized = sanitized.replace(/<form[^>]*>[\s\S]*?<\/form>/gi, '');
  return sanitized;
}

function renderModal(): void {
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <span class="modal-title">Export Preview</span>
        <span class="note-count">${notes.length} notes from current page</span>
        <button class="close-btn" id="closeBtn">×</button>
      </div>
      <div class="modal-body">
        ${notes.length === 0 ? '<div class="empty-state">No notes to export</div>' : notes.map(note => `
          <div class="note-item">
            <div class="note-original">"${note.originalText.length > 100 ? note.originalText.slice(0, 100) + '...' : note.originalText}"</div>
            <div class="note-response">${sanitizeHtml(marked.parse(note.aiResponse.slice(0, 200) + (note.aiResponse.length > 200 ? '...' : '')) as string)}</div>
          </div>
        `).join('')}
      </div>
      <div class="modal-footer">
        <button class="btn btn-cancel" id="cancelBtn">Cancel</button>
        <button class="btn btn-confirm" id="confirmBtn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          Download
        </button>
      </div>
    </div>
  `;

  // Add styles
  const style = document.createElement('style');
  style.textContent = `
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: rgba(100, 116, 139, 0.4);
      backdrop-filter: blur(4px);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .modal-content {
      background: #ffffff;
      border-radius: 16px;
      width: 100%;
      max-width: 520px;
      max-height: 85vh;
      overflow: hidden;
      box-shadow: 0 24px 48px rgba(0, 0, 0, 0.12), 0 8px 16px rgba(0, 0, 0, 0.08);
      display: flex;
      flex-direction: column;
    }
    .modal-header {
      padding: 20px 24px 16px;
      border-bottom: 1px solid #f1f5f9;
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .modal-title {
      font-size: 16px;
      font-weight: 600;
      color: #0f172a;
      flex: 1;
    }
    .note-count {
      font-size: 12px;
      color: #64748b;
      font-weight: 400;
    }
    .close-btn {
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: none;
      border: none;
      color: #94a3af;
      border-radius: 6px;
      cursor: pointer;
      font-size: 20px;
    }
    .close-btn:hover { background: #f1f5f9; color: #475569; }
    .modal-body {
      padding: 16px 24px;
      max-height: calc(85vh - 140px);
      overflow-y: auto;
    }
    .note-item {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 14px 16px;
      margin-bottom: 12px;
    }
    .note-item:last-child { margin-bottom: 0; }
    .note-original {
      font-size: 13px;
      color: #475569;
      border-left: 3px solid #3b82f6;
      padding-left: 10px;
      margin-bottom: 8px;
      font-style: italic;
    }
    .note-response {
      font-size: 13px;
      color: #334155;
      line-height: 1.5;
    }
    .note-response h1, .note-response h2, .note-response h3 { font-size: 14px; font-weight: 600; margin: 8px 0 4px; }
    .note-response p { margin: 4px 0; }
    .note-response code { background: rgba(0,0,0,0.06); padding: 1px 4px; border-radius: 3px; font-size: 13px; }
    .note-response pre { background: rgba(0,0,0,0.06); padding: 8px; border-radius: 4px; overflow-x: auto; }
    .modal-footer {
      padding: 16px 24px;
      border-top: 1px solid #f1f5f9;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .btn {
      padding: 9px 18px;
      font-size: 13px;
      font-weight: 500;
      border-radius: 8px;
      cursor: pointer;
      border: none;
      transition: background 150ms;
    }
    .btn-cancel { background: #f1f5f9; color: #475569; }
    .btn-cancel:hover { background: #e2e8f0; }
    .btn-confirm { background: #0f172a; color: #ffffff; display: flex; align-items: center; gap: 6px; }
    .btn-confirm:hover { background: #1e293b; }
    .btn-confirm:active { transform: scale(0.98); }
    .empty-state { color: #94a3af; text-align: center; padding: 24px; }
  `;
  document.head.appendChild(style);

  // Bind events after DOM is ready
  const closeBtn = document.getElementById('closeBtn');
  const cancelBtn = document.getElementById('cancelBtn');
  const confirmBtn = document.getElementById('confirmBtn');

  closeBtn?.addEventListener('click', () => window.close());
  cancelBtn?.addEventListener('click', () => window.close());
  confirmBtn?.addEventListener('click', () => {
    // Send message to opener and close
    if (window.opener) {
      window.opener.postMessage({ type: 'EXPORT_CONFIRM', notes }, '*');
    }
    window.close();
  });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', renderModal);
} else {
  renderModal();
}
