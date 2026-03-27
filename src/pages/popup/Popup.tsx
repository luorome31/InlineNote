import React, { useState, useEffect } from 'react';
import '@pages/popup/popup.css';
import type { NoteData } from '@pages/background/messageTypes';
import type { PromptTemplate, StorageSchema } from '@pages/background/storage.types';
import { PROVIDERS, DEFAULT_PROMPTS } from '@pages/background/storage.types';

const STORAGE_KEYS: (keyof StorageSchema)[] = ['apiKeys', 'prompts', 'selectedProvider', 'selectedPromptId', 'disabledSites'];

export default function Popup() {
  const [provider, setProvider] = useState<string>('DeepSeek');
  const [prompts, setPrompts] = useState<PromptTemplate[]>(DEFAULT_PROMPTS);
  const [selectedPromptId, setSelectedPromptId] = useState<string>('default-summary');
  const [notes, setNotes] = useState<NoteData[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUrl, setCurrentUrl] = useState<string>('');
  const [siteDisabled, setSiteDisabled] = useState(false);
  const [disabledSites, setDisabledSites] = useState<string[]>([]);

  useEffect(() => {
    // Load settings from storage
    chrome.storage.local.get(STORAGE_KEYS, (result) => {
      if (result.selectedProvider) setProvider(result.selectedProvider);
      if (result.prompts?.length) setPrompts(result.prompts);
      if (result.selectedPromptId) setSelectedPromptId(result.selectedPromptId);
      if (result.disabledSites) setDisabledSites(result.disabledSites);
    });

    // Get current tab info and notes
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const url = tabs[0]?.url || '';
      setCurrentUrl(url);

      // Check if current site is disabled
      try {
        const hostname = new URL(url).hostname;
        chrome.storage.local.get(['disabledSites'], (result) => {
          const sites = result.disabledSites || [];
          setSiteDisabled(sites.includes(hostname));
        });
      } catch {
        // Invalid URL
      }

      console.log('[Popup] Query tabs result:', tabs[0]?.id, url);
      if (tabs[0]?.id) {
        console.log('[Popup] Sending GET_NOTES to tab:', tabs[0].id);
        chrome.tabs.sendMessage(tabs[0].id, { type: 'GET_NOTES', direction: 'to-content' }, (response) => {
          console.log('[Popup] Received response:', response);
          console.log('[Popup] chrome.runtime.lastError:', chrome.runtime.lastError?.message);
          if (chrome.runtime.lastError) {
            console.log('[Popup] No response from content script:', chrome.runtime.lastError.message);
          } else if (response?.notes) {
            console.log('[Popup] Found', response.notes.length, 'notes');
            setNotes(response.notes);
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

    // Listen for notes updated from content script
    const handleMessage = (message: { type: string; notes?: NoteData[] }) => {
      if (message.type === 'NOTES_UPDATED' && message.notes) {
        console.log('[Popup] Received NOTES_UPDATED:', message.notes.length, 'notes');
        setNotes(message.notes);
      }
    };
    chrome.runtime.onMessage.addListener(handleMessage);
    return () => chrome.runtime.onMessage.removeListener(handleMessage);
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

  const handleToggleSite = () => {
    try {
      const hostname = new URL(currentUrl).hostname;
      let newDisabledSites: string[];

      if (siteDisabled) {
        // Re-enable site
        newDisabledSites = disabledSites.filter(s => s !== hostname);
      } else {
        // Disable site
        newDisabledSites = [...disabledSites, hostname];
      }

      setDisabledSites(newDisabledSites);
      setSiteDisabled(!siteDisabled);
      chrome.storage.local.set({ disabledSites: newDisabledSites });

      // Notify content script to update site disabled state
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.id) {
          chrome.tabs.sendMessage(tabs[0].id, {
            type: 'SITE_DISABLED',
            direction: 'to-content',
            disabled: !siteDisabled
          }).catch(() => {});
        }
      });
    } catch {
      // Invalid URL
    }
  };

  const handleOpenSettings = () => {
    chrome.runtime.openOptionsPage();
  };

  const handleExport = () => {
    if (notes.length === 0) return;

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      downloadMarkdown(notes, tabs[0]?.title || 'notes');
    });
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

  return (
    <div className="popup-container">
      {/* Header with settings */}
      <div className="popup-header">
        <button
          className="settings-btn"
          onClick={handleOpenSettings}
          aria-label="Open settings"
          title="Settings"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>

      {/* Site Toggle */}
      <div className="site-toggle">
        <span className="site-toggle-label">Disable on this site</span>
        <button
          className={`toggle-switch ${siteDisabled ? 'active' : ''}`}
          onClick={handleToggleSite}
          role="switch"
          aria-checked={siteDisabled}
          aria-label="Toggle site disable"
        >
          <span className="toggle-slider" />
        </button>
      </div>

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
          disabled={siteDisabled}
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
          disabled={siteDisabled}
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
            disabled={notes.length === 0 || siteDisabled}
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
