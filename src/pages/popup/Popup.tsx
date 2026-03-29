import React, { useState, useEffect } from 'react';
import type { NoteData } from '@pages/background/messageTypes';
import type { APIKeyItem, PromptTemplate, StorageSchema } from '@pages/background/storage.types';
import { PROVIDERS, DEFAULT_PROMPTS } from '@pages/background/storage.types';
import { apiConfig } from '@pages/background/config';

const STORAGE_KEYS: (keyof StorageSchema)[] = [
  'apiKeys',
  'prompts',
  'selectedProvider',
  'selectedPromptId',
  'disabledSites',
  'showThinkContent',
];

export default function Popup() {
  const [provider, setProvider] = useState<string>('DeepSeek');
  const [apiKeys, setApiKeys] = useState<APIKeyItem[]>([]);
  const [prompts, setPrompts] = useState<PromptTemplate[]>(DEFAULT_PROMPTS);
  const [selectedPromptId, setSelectedPromptId] = useState<string>('default-summary');
  const [notes, setNotes] = useState<NoteData[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUrl, setCurrentUrl] = useState<string>('');
  const [siteDisabled, setSiteDisabled] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- used via functional setState update
  const [disabledSites, setDisabledSites] = useState<string[]>([]);
  const [showThinkContent, setShowThinkContent] = useState(true);

  // Get sorted providers from apiKeys with id, fallback to PROVIDERS
  const sortedProviderItems =
    apiKeys.length > 0 ? [...apiKeys].sort((a, b) => a.displayOrder - b.displayOrder) : [];
  // For display, use name; for selection, use id
  const providerOptions =
    sortedProviderItems.length > 0
      ? sortedProviderItems.map((k) => ({ id: k.id, name: k.name }))
      : PROVIDERS.map((p) => ({ id: p, name: p }));

  useEffect(() => {
    // Load settings from storage
    chrome.storage.local.get(STORAGE_KEYS, (result: Partial<StorageSchema>) => {
      if (result.selectedProvider) setProvider(result.selectedProvider);
      if (result.apiKeys?.length) setApiKeys(result.apiKeys);
      if (result.prompts?.length) setPrompts(result.prompts);
      if (result.selectedPromptId) setSelectedPromptId(result.selectedPromptId);
      if (result.disabledSites) setDisabledSites(result.disabledSites);
      if (result.showThinkContent !== undefined) setShowThinkContent(result.showThinkContent);
    });

    // Get current tab info and notes
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const url = tabs[0]?.url || '';
      setCurrentUrl(url);

      // Check if current site is disabled
      try {
        const hostname = new URL(url).hostname;
        chrome.storage.local.get(['disabledSites'], (result: { disabledSites?: string[] }) => {
          const sites = result.disabledSites || [];
          setSiteDisabled(sites.includes(hostname));
        });
      } catch {
        // Invalid URL
      }

      if (apiConfig.debug) console.log('[Popup] Query tabs result:', tabs[0]?.id, url);
      if (tabs[0]?.id) {
        if (apiConfig.debug) console.log('[Popup] Sending GET_NOTES to tab:', tabs[0].id);
        chrome.tabs.sendMessage(
          tabs[0].id,
          { type: 'GET_NOTES', direction: 'to-content' },
          (response: { notes?: NoteData[] } | undefined) => {
            if (apiConfig.debug) console.log('[Popup] Received response:', response);
            if (apiConfig.debug)
              console.log('[Popup] chrome.runtime.lastError:', chrome.runtime.lastError?.message);
            if (chrome.runtime.lastError) {
              if (apiConfig.debug)
                console.log(
                  '[Popup] No response from content script:',
                  chrome.runtime.lastError.message
                );
            } else if (response?.notes) {
              if (apiConfig.debug) console.log('[Popup] Found', response.notes.length, 'notes');
              setNotes(response.notes);
            } else {
              if (apiConfig.debug)
                console.log('[Popup] No notes in response or response is undefined');
            }
            setLoading(false);
          }
        );
      } else {
        if (apiConfig.debug) console.log('[Popup] No active tab found');
        setLoading(false);
      }
    });

    // Listen for notes updated from content script
    const handleMessage = (
      message: { type: string; notes?: NoteData[] },
      sender: chrome.runtime.MessageSender
    ) => {
      if (message.type === 'NOTES_UPDATED' && message.notes) {
        // Only accept updates from the currently active tab
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          const activeTabId = tabs[0]?.id;
          if (activeTabId && sender.tab?.id === activeTabId) {
            if (apiConfig.debug)
              console.log('[Popup] Received NOTES_UPDATED:', message.notes!.length, 'notes');
            setNotes(message.notes!);
          }
        });
      }
    };
    chrome.runtime.onMessage.addListener(handleMessage);
    return () => chrome.runtime.onMessage.removeListener(handleMessage);
  }, []);

  const handleProviderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newProviderId = e.target.value;
    setProvider(newProviderId);
    chrome.storage.local.set({ selectedProvider: newProviderId });
  };

  const handlePromptChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newPromptId = e.target.value;
    setSelectedPromptId(newPromptId);
    chrome.storage.local.set({ selectedPromptId: newPromptId });
  };

  const handleToggleSite = () => {
    try {
      const hostname = new URL(currentUrl).hostname;

      setDisabledSites((prev) => {
        const newDisabledSites = prev.includes(hostname)
          ? prev.filter((s) => s !== hostname)
          : [...prev, hostname];
        // Save to storage after state update
        chrome.storage.local.set({ disabledSites: newDisabledSites });
        // Notify content script to update site disabled state
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0]?.id) {
            chrome.tabs
              .sendMessage(tabs[0].id, {
                type: 'SITE_DISABLED',
                direction: 'to-content',
                disabled: !prev.includes(hostname),
              })
              .catch(() => {});
          }
        });
        return newDisabledSites;
      });
      setSiteDisabled((prev) => !prev);
    } catch {
      // Invalid URL
    }
  };

  const handleToggleThink = () => {
    const newValue = !showThinkContent;
    setShowThinkContent(newValue);
    chrome.storage.local.set({ showThinkContent: newValue });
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
        const quote =
          note.originalText.length > 100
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

  return (
    <div className="popup-container">
      {/* Header with plugin name and settings */}
      <div className="popup-header">
        <span className="popup-title">InlineNote</span>
        <button
          className="settings-btn"
          onClick={handleOpenSettings}
          aria-label="Open settings"
          title="Settings"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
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

      {/* Show Think Content Toggle */}
      <div className="site-toggle">
        <span className="site-toggle-label">Show think content</span>
        <button
          className={`toggle-switch ${!showThinkContent ? 'active' : ''}`}
          onClick={handleToggleThink}
          role="switch"
          aria-checked={showThinkContent}
          aria-label="Toggle show think content"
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
          {providerOptions.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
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
            <div className="popup-note-count">No notes for this page</div>
          ) : (
            <div className="popup-note-count">
              {notes.length} note{notes.length !== 1 ? 's' : ''} on this page
            </div>
          )}
        </>
      )}
    </div>
  );
}
