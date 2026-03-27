import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { marked } from 'marked';
import type { NoteData } from '@pages/background/messageTypes';

// Get notes from URL params
const urlParams = new URLSearchParams(window.location.search);
const notesData = urlParams.get('notes');
const pageTitle = urlParams.get('title') || 'Notes';
const initialNotes: NoteData[] = notesData ? JSON.parse(decodeURIComponent(notesData)) : [];

function ExportPage() {
  const [notes] = useState<NoteData[]>(initialNotes);

  const handleClose = () => window.close();
  const handleCancel = () => window.close();

  const handleConfirm = () => {
    if (window.opener) {
      window.opener.postMessage({ type: 'EXPORT_CONFIRM', notes }, '*');
    }
    window.close();
  };

  return (
    <div className="modal-page">
      <div className="modal-content">
        <div className="modal-header">
          <span className="modal-title">Export Preview</span>
          <span className="note-count">{notes.length} notes from current page</span>
          <button className="close-btn" onClick={handleClose}>×</button>
        </div>
        <div className="modal-body">
          {notes.length === 0 ? (
            <div className="empty-state">No notes to export</div>
          ) : (
            notes.map((note, index) => (
              <div key={index} className="note-item">
                <div className="note-original">
                  "{note.originalText.length > 100 ? note.originalText.slice(0, 100) + '...' : note.originalText}"
                </div>
                <div
                  className="note-response"
                  dangerouslySetInnerHTML={{
                    __html: marked.parse(
                      note.aiResponse.slice(0, 200) + (note.aiResponse.length > 200 ? '...' : '')
                    ) as string
                  }}
                />
              </div>
            ))
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-cancel" onClick={handleCancel}>Cancel</button>
          <button className="btn btn-confirm" onClick={handleConfirm}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Download
          </button>
        </div>
      </div>
      <style>{`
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
      `}</style>
    </div>
  );
}

const rootContainer = document.querySelector('#app');
if (rootContainer) {
  const root = createRoot(rootContainer);
  root.render(<ExportPage />);
}
