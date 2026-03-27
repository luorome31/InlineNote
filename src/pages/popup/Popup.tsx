import React, { useState, useEffect, useRef } from 'react';
import '@pages/popup/popup.css';
import { ExportModal } from './ExportModal';
import type { NoteData } from '@pages/background/messageTypes';
import type { PromptTemplate, StorageSchema } from '@pages/background/storage.types';
import { PROVIDERS, DEFAULT_PROMPTS } from '@pages/background/storage.types';

const STORAGE_KEYS: (keyof StorageSchema)[] = ['apiKeys', 'prompts', 'selectedProvider', 'selectedPromptId'];

export default function Popup() {
  const [provider, setProvider] = useState<string>('DeepSeek');
  const [prompts, setPrompts] = useState<PromptTemplate[]>(DEFAULT_PROMPTS);
  const [selectedPromptId, setSelectedPromptId] = useState<string>('default-summary');
  const [notes, setNotes] = useState<NoteData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showExportModal, setShowExportModal] = useState(false);
  const notesRef = useRef<NoteData[]>([]);

  useEffect(() => {
    // Load settings from storage
    chrome.storage.local.get(STORAGE_KEYS, (result) => {
      if (result.selectedProvider) setProvider(result.selectedProvider);
      if (result.prompts?.length) setPrompts(result.prompts);
      if (result.selectedPromptId) setSelectedPromptId(result.selectedPromptId);
    });

    // Get current tab notes
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      console.log('[Popup] Query tabs result:', tabs[0]?.id, tabs[0]?.url);
      if (tabs[0]?.id) {
        console.log('[Popup] Sending GET_NOTES to tab:', tabs[0].id);
        chrome.tabs.sendMessage(tabs[0].id, { type: 'GET_NOTES', direction: 'to-content' }, (response) => {
          console.log('[Popup] Received response:', response);
          console.log('[Popup] chrome.runtime.lastError:', chrome.runtime.lastError?.message);
          // Handle chrome.runtime.lastError when content script doesn't respond
          if (chrome.runtime.lastError) {
            console.log('[Popup] No response from content script:', chrome.runtime.lastError.message);
          } else if (response?.notes) {
            console.log('[Popup] Found', response.notes.length, 'notes');
            setNotes(response.notes);
            notesRef.current = response.notes;
          } else {
            console.log('[Popup] No notes in response or response is undefined');
          }
          setLoading(false);
        });
      } else {
        console.log('[Popup] No active tab found');
        setLoading(false);
      }
    });

    // Listen for export confirm from modal window
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'EXPORT_CONFIRM') {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          downloadMarkdown(notesRef.current, tabs[0]?.title || 'notes');
        });
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleProviderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newProvider = e.target.value;
    setProvider(newProvider);
    chrome.storage.local.set({ selectedProvider: newProvider });
  };

  const handlePromptChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newPromptId = e.target.value;
    setSelectedPromptId(newPromptId);
    chrome.storage.local.set({ selectedPromptId: newPromptId });
  };

  const handleExport = () => {
    if (notesRef.current.length === 0) return;
    setShowExportModal(true);
  };

  const downloadMarkdown = (notes: NoteData[], pageTitle: string) => {
    const content = notes
      .map((note) => {
        const quote = note.originalText.length > 100
          ? note.originalText.slice(0, 100) + '...'
          : note.originalText;
        return `> ${quote}\n\n${note.aiResponse}`;
      })
      .join('\n\n---\n\n');

    const blob = new Blob([`# ${pageTitle}\n\n${content}`], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pageTitle.replace(/[^a-z0-9]/gi, '_')}_notes.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedPrompt = prompts.find((p) => p.id === selectedPromptId);

  // If export modal is shown, render it instead
  if (showExportModal) {
    return (
      <ExportModal
        notes={notesRef.current}
        pageUrl=""
        pageTitle="Export Preview"
        onConfirm={() => {
          chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            downloadMarkdown(notesRef.current, tabs[0]?.title || 'notes');
          });
          setShowExportModal(false);
        }}
        onCancel={() => setShowExportModal(false)}
      />
    );
  }

  return (
    <div className="popup-container">
      <div className="select-group">
        <label className="select-label" htmlFor="provider-select">
          Provider
        </label>
        <select
          id="provider-select"
          className="select-input"
          value={provider}
          onChange={handleProviderChange}
          aria-label="Select LLM Provider"
        >
          {PROVIDERS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div className="select-group">
        <label className="select-label" htmlFor="prompt-select">
          Prompt Template
        </label>
        <select
          id="prompt-select"
          className="select-input"
          value={selectedPromptId}
          onChange={handlePromptChange}
          aria-label="Select Prompt Template"
        >
          {prompts.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="empty-state">Loading...</div>
      ) : (
        <>
          <button
            className="export-btn"
            onClick={handleExport}
            disabled={notesRef.current.length === 0}
            aria-label="Export notes"
          >
            <svg
              className="export-icon"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Export
          </button>
          {notes.length === 0 ? (
            <div className="note-count">No notes for this page</div>
          ) : (
            <div className="note-count">{notes.length} note{notes.length !== 1 ? 's' : ''} on this page</div>
          )}
        </>
      )}
    </div>
  );
}