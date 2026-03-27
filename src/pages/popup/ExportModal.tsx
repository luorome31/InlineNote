// src/pages/popup/ExportModal.tsx

import React from 'react';
import { marked } from 'marked';
import type { NoteData } from '@pages/background/messageTypes';

marked.setOptions({
  breaks: true,
});

interface ExportModalProps {
  notes: NoteData[];
  pageUrl: string;
  pageTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ExportModal({ notes, pageTitle, onConfirm, onCancel }: ExportModalProps) {
  const handleConfirm = () => {
    onConfirm();
  };

  const sanitizeHtml = (html: string): string => {
    let sanitized = html;
    sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    sanitized = sanitized.replace(/\s*on\w+="[^"]*"/gi, '');
    sanitized = sanitized.replace(/\s*on\w+='[^']*'/gi, '');
    sanitized = sanitized.replace(/href\s*=\s*["']javascript:[^"']*["']/gi, 'href="#"');
    sanitized = sanitized.replace(/<iframe[^>]*>[\s\S]*?<\/iframe>/gi, '');
    sanitized = sanitized.replace(/<object[^>]*>[\s\S]*?<\/object>/gi, '');
    sanitized = sanitized.replace(/<form[^>]*>[\s\S]*?<\/form>/gi, '');
    return sanitized;
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <span className="modal-title">Export Preview</span>
          <span className="note-count">{notes.length} notes from current page</span>
          <button className="close-btn" onClick={onCancel}>×</button>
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
                    __html: sanitizeHtml(
                      marked.parse(
                        note.aiResponse.slice(0, 200) + (note.aiResponse.length > 200 ? '...' : '')
                      ) as string
                    )
                  }}
                />
              </div>
            ))
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-cancel" onClick={onCancel}>Cancel</button>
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
    </div>
  );
}
