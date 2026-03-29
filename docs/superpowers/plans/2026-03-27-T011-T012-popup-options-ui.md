# T011 + T012: Popup UI & Options UI Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement Popup UI (T011) with provider/prompt selectors and export, and Options UI (T012) with API key and prompt template management.

**Architecture:**
- T011: Popup 页面实现浅色极简 UI，包含 Provider/Prompt 下拉选择器和导出功能
- T012: Options 页面实现卡片式布局，包含 API Keys 和 Prompt Templates 的完整 CRUD
- 两个页面共享 chrome.storage.local 存储数据结构

**Tech Stack:** React 19, TypeScript, Tailwind CSS 4, Shadow DOM

---

## Chunk 1: Storage Types & Constants

Define shared storage types and constants used by both Popup and Options.

**Files:**
- Create: `src/pages/background/storage.types.ts`
- Modify: `src/pages/background/storageService.ts:1-65`
- Test: `src/pages/background/storage.types.test.ts`

- [ ] **Step 1: Create storage.types.ts with TypeScript interfaces**

```typescript
// src/pages/background/storage.types.ts

export interface APIKeyItem {
  id: string;
  provider: string;
  key: string;
}

export interface PromptTemplate {
  id: string;
  name: string;
  content: string;
  createdAt: number;
  updatedAt: number;
}

export interface StorageSchema {
  apiKeys: APIKeyItem[];
  prompts: PromptTemplate[];
  selectedProvider: string;
  selectedPromptId: string;
}

export const DEFAULT_PROMPTS: PromptTemplate[] = [
  {
    id: 'default-summary',
    name: 'Summary',
    content: 'Summarize the following text concisely: {{text}}',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'default-translate',
    name: 'Translate',
    content: 'Translate to English: {{text}}',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
];

export const PROVIDERS = ['DeepSeek', 'OpenAI', 'Local'] as const;
export type Provider = (typeof PROVIDERS)[number];
```

- [ ] **Step 2: Run TypeScript check to verify types compile**

Run: `npx tsc --noEmit`
Expected: No errors related to storage.types.ts

- [ ] **Step 3: Write basic storage types test**

```typescript
// src/pages/background/storage.types.test.ts
import { describe, it, expect } from 'vitest';
import { DEFAULT_PROMPTS, PROVIDERS, type PromptTemplate } from './storage.types';

describe('storage.types', () => {
  it('should have valid default prompts', () => {
    expect(DEFAULT_PROMPTS).toHaveLength(2);
    expect(DEFAULT_PROMPTS[0].name).toBe('Summary');
    expect(DEFAULT_PROMPTS[1].name).toBe('Translate');
  });

  it('should have valid providers', () => {
    expect(PROVIDERS).toContain('DeepSeek');
    expect(PROVIDERS).toContain('OpenAI');
    expect(PROVIDERS).toContain('Local');
  });

  it('should have valid prompt template structure', () => {
    const prompt: PromptTemplate = DEFAULT_PROMPTS[0];
    expect(prompt).toHaveProperty('id');
    expect(prompt).toHaveProperty('name');
    expect(prompt).toHaveProperty('content');
    expect(prompt.content).toContain('{{text}}');
  });
});
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:run -- src/pages/background/storage.types.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/pages/background/storage.types.ts src/pages/background/storage.types.test.ts
git commit -m "feat(T011-T012): add storage types and constants"
```

---

## Chunk 2: T011 Popup UI - CSS Styles

Create popup.css with styles per t011 design doc.

**Files:**
- Create: `src/pages/popup/popup.css`

- [ ] **Step 1: Create popup.css with complete styles**

```css
/* src/pages/popup/popup.css */

/* Container */
.popup-container {
  width: 320px;
  min-height: 200px;
  padding: 16px;
  background: #ffffff;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

/* Select Groups */
.select-group {
  margin-bottom: 16px;
}

.select-label {
  display: block;
  font-size: 11px;
  font-weight: 500;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 6px;
}

.select-input {
  width: 100%;
  padding: 10px 36px 10px 12px;
  font-size: 14px;
  font-weight: 450;
  color: #1e293b;
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  cursor: pointer;
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 12px center;
  transition: border-color 150ms, box-shadow 150ms, background-color 150ms;
}

.select-input:hover {
  border-color: #94a3af;
  background-color: #f1f5f9;
}

.select-input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  background-color: #fff;
}

/* Export Button */
.export-btn {
  width: 100%;
  padding: 14px 20px;
  font-size: 14px;
  font-weight: 500;
  color: #ffffff;
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  border: none;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  transition: transform 150ms, box-shadow 150ms, opacity 150ms;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.25);
}

.export-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.35);
}

.export-btn:active:not(:disabled) {
  transform: translateY(0);
  box-shadow: 0 1px 4px rgba(59, 130, 246, 0.2);
}

.export-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.export-icon {
  width: 20px;
  height: 20px;
}

/* Empty State */
.empty-state {
  text-align: center;
  padding: 24px 16px;
  color: #94a3af;
  font-size: 13px;
}

/* Note Count Badge */
.note-count {
  font-size: 11px;
  color: #64748b;
  text-align: center;
  margin-top: 12px;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/pages/popup/popup.css
git commit -m "feat(T011): add popup CSS styles"
```

---

## Chunk 3: T011 Popup UI - Component Implementation

Implement Popup.tsx with provider/prompt selectors and export functionality.

**Files:**
- Modify: `src/pages/popup/Popup.tsx`
- Modify: `src/pages/popup/index.css` (update body styles)
- Modify: `src/pages/popup/index.tsx` (add popup.css import)
- Test: `src/pages/popup/Popup.test.tsx`

- [ ] **Step 1: Update index.css body styles**

```css
/* src/pages/popup/index.css */
body {
  width: 320px;
  min-height: 200px;
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  background: #ffffff;
}
```

- [ ] **Step 2: Update index.tsx to import popup.css correctly**

```tsx
// src/pages/popup/index.tsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import '@pages/popup/index.css';
import '@pages/popup/popup.css';
import '@assets/styles/tailwind.css';
import Popup from '@pages/popup/Popup';

function init() {
  const rootContainer = document.querySelector('#__root');
  if (!rootContainer) throw new Error("Can't find Popup root element");
  const root = createRoot(rootContainer);
  root.render(<Popup />);
}

init();
```

- [ ] **Step 3: Write Popup test**

```tsx
// src/pages/popup/Popup.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Popup from './Popup';

// Mock chrome.storage
const mockStorage = {
  apiKeys: [],
  prompts: [
    { id: '1', name: 'Summary', content: 'Summarize: {{text}}', createdAt: 0, updatedAt: 0 },
  ],
  selectedProvider: 'DeepSeek',
  selectedPromptId: '1',
};

vi.mock('chrome', () => ({
  storage: {
    local: {
      get: vi.fn((keys, cb) => cb(mockStorage)),
      set: vi.fn(),
    },
  },
}));

describe('Popup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders provider and prompt selectors', () => {
    render(<Popup />);
    expect(screen.getByLabelText(/provider/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/prompt template/i)).toBeInTheDocument();
  });

  it('renders export button', () => {
    render(<Popup />);
    expect(screen.getByRole('button', { name: /export/i })).toBeInTheDocument();
  });

  it('disables export button when no notes selected', () => {
    render(<Popup />);
    const exportBtn = screen.getByRole('button', { name: /export/i });
    expect(exportBtn).toBeDisabled();
  });
});
```

- [ ] **Step 4: Run test to verify it fails (no implementation yet)**

Run: `npm run test:run -- src/pages/popup/Popup.test.tsx`
Expected: FAIL - Popup component not implemented

- [ ] **Step 5: Implement Popup.tsx**

```tsx
// src/pages/popup/Popup.tsx
import React, { useState, useEffect } from 'react';
import '@pages/popup/popup.css';
import { ExportPreviewModal } from '@pages/content/components/ExportPreviewModal';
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

  useEffect(() => {
    // Load settings from storage
    chrome.storage.local.get(STORAGE_KEYS, (result) => {
      if (result.selectedProvider) setProvider(result.selectedProvider);
      if (result.prompts?.length) setPrompts(result.prompts);
      if (result.selectedPromptId) setSelectedPromptId(result.selectedPromptId);
    });

    // Get current tab notes
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'GET_NOTES' }, (response) => {
          if (response?.notes) {
            setNotes(response.notes);
          }
          setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });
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
    if (notes.length === 0) return;

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const modal = new ExportPreviewModal({
        notes,
        pageUrl: tabs[0]?.url || '',
        pageTitle: tabs[0]?.title || 'Notes',
        onConfirm: () => {
          downloadMarkdown(notes, tabs[0]?.title || 'notes');
          modal.unmount();
        },
        onCancel: () => modal.unmount(),
      });
      modal.mount();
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
      ) : notes.length === 0 ? (
        <div className="empty-state">No notes for this page</div>
      ) : (
        <>
          <button
            className="export-btn"
            onClick={handleExport}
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
          <div className="note-count">{notes.length} note{notes.length !== 1 ? 's' : ''} on this page</div>
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm run test:run -- src/pages/popup/Popup.test.tsx`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/pages/popup/Popup.tsx src/pages/popup/Popup.test.tsx src/pages/popup/index.tsx src/pages/popup/index.css
git commit -m "feat(T011): implement Popup UI with provider/prompt selectors and export"
```

---

## Chunk 4: ExportPreviewModal Light Theme

Adapt ExportPreviewModal to support light theme for Popup usage.

**Files:**
- Modify: `src/pages/content/components/ExportPreviewModal.tsx:1-253`
- Test: `src/pages/content/components/ExportPreviewModal.test.ts`

- [ ] **Step 1: Write test for light theme variant**

```typescript
// src/pages/content/components/ExportPreviewModal.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ExportPreviewModal, type ExportPreviewModalOptions } from './ExportPreviewModal';
import type { NoteData } from '@pages/background/messageTypes';

describe('ExportPreviewModal', () => {
  const mockNotes: NoteData[] = [
    {
      id: '1',
      originalText: 'Test original text',
      aiResponse: 'Test AI response',
      createdAt: Date.now(),
    },
  ];

  const createModal = (options: Partial<ExportPreviewModalOptions> = {}): ExportPreviewModal => {
    return new ExportPreviewModal({
      notes: mockNotes,
      pageUrl: 'https://example.com',
      pageTitle: 'Test Page',
      onConfirm: vi.fn(),
      onCancel: vi.fn(),
      ...options,
    });
  };

  it('mounts without errors', () => {
    const modal = createModal();
    modal.mount();
    expect(document.querySelector('.__inlinenote_export_modal_host')).toBeInTheDocument();
    modal.unmount();
  });

  it('unmounts and removes from DOM', () => {
    const modal = createModal();
    modal.mount();
    modal.unmount();
    expect(document.querySelector('.__inlinenote_export_modal_host')).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails (light theme not implemented)**

Run: `npm run test:run -- src/pages/content/components/ExportPreviewModal.test.ts`
Expected: Existing tests pass, new test for light theme pending

- [ ] **Step 3: Add light theme support to ExportPreviewModal**

Modify the render() method to accept a theme parameter and apply light theme styles when specified:

```typescript
// Add to ExportPreviewModal class
private _theme: 'dark' | 'light' = 'dark';

constructor(options: ExportPreviewModalOptions, theme: 'dark' | 'light' = 'dark') {
  super(options);
  this._theme = theme;
}

// Modify render() method to include light theme styles
// Add after existing dark theme styles:
if (this._theme === 'light') {
  // Light theme overrides
  const lightStyles = `
    .modal-overlay {
      background: rgba(100, 116, 139, 0.4);
      backdrop-filter: blur(4px);
    }
    .modal-content {
      background: #ffffff;
      border-radius: 16px;
      box-shadow: 0 24px 48px rgba(0, 0, 0, 0.12), 0 8px 16px rgba(0, 0, 0, 0.08);
    }
    .modal-header {
      border-bottom: 1px solid #f1f5f9;
    }
    .modal-title {
      color: #0f172a;
    }
    .close-btn {
      color: #94a3af;
    }
    .close-btn:hover {
      color: #475569;
    }
    .note-item {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
    }
    .note-original {
      color: #475569;
      border-left-color: #3b82f6;
    }
    .note-response {
      color: #334155;
    }
    .btn-cancel {
      background: #f1f5f9;
      color: #475569;
    }
    .btn-cancel:hover {
      background: #e2e8f0;
    }
    .btn-confirm {
      background: #0f172a;
      color: #ffffff;
    }
    .btn-confirm:hover {
      background: #1e293b;
    }
  `;
  style.textContent += lightStyles;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:run -- src/pages/content/components/ExportPreviewModal.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/pages/content/components/ExportPreviewModal.tsx
git commit -m "feat(T011): add light theme support to ExportPreviewModal"
```

---

## Chunk 5: T012 Options UI - CSS Styles

Create options.css with styles per t012 design doc.

**Files:**
- Create: `src/pages/options/options.css`

- [ ] **Step 1: Create options.css with complete styles**

```css
/* src/pages/options/options.css */

/* Page Container */
.page-container {
  max-width: 640px;
  margin: 0 auto;
  padding: 32px 24px;
  background: #f8fafc;
  min-height: 100vh;
}

/* Section Card */
.section-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  margin-bottom: 20px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

/* Section Header */
.section-header {
  padding: 16px 20px;
  border-bottom: 1px solid #f1f5f9;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
}

.section-icon {
  width: 18px;
  height: 18px;
  color: #3b82f6;
}

/* API Key Item */
.api-key-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 20px;
  border-bottom: 1px solid #f8fafc;
  transition: background 150ms;
}

.api-key-item:last-of-type {
  border-bottom: none;
}

.api-key-item:hover {
  background: #fafbfc;
}

.provider-name {
  width: 100px;
  font-size: 13px;
  font-weight: 500;
  color: #475569;
}

.key-input-wrapper {
  flex: 1;
  position: relative;
}

.key-input {
  width: 100%;
  padding: 9px 14px;
  font-size: 13px;
  font-family: 'SF Mono', Monaco, monospace;
  color: #1e293b;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  transition: border-color 150ms, background 150ms, box-shadow 150ms;
}

.key-input:focus {
  outline: none;
  border-color: #3b82f6;
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.key-input::placeholder {
  color: #94a3af;
}

.key-status {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.key-status.valid {
  color: #22c55e;
}

.key-status.invalid {
  color: #ef4444;
}

.key-status.testing {
  color: #94a3af;
}

/* Delete Button */
.delete-btn {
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
  transition: color 150ms, background 150ms;
}

.delete-btn:hover {
  color: #ef4444;
  background: #fef2f2;
}

/* Add Button */
.add-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: calc(100% - 40px);
  margin: 12px 20px 16px;
  padding: 10px 16px;
  font-size: 13px;
  font-weight: 500;
  color: #64748b;
  background: none;
  border: 1.5px dashed #cbd5e1;
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 150ms, color 150ms, background 150ms;
}

.add-btn:hover {
  border-color: #3b82f6;
  color: #3b82f6;
  background: #f8fafc;
}

/* Template Item */
.template-item {
  padding: 16px 20px;
  border-bottom: 1px solid #f8fafc;
}

.template-item:last-of-type {
  border-bottom: none;
}

.template-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.template-name {
  font-size: 13px;
  font-weight: 500;
  color: #475569;
}

.template-actions {
  display: flex;
  gap: 4px;
}

.template-textarea {
  width: 100%;
  min-height: 56px;
  padding: 10px 14px;
  font-size: 13px;
  font-family: 'SF Mono', Monaco, monospace;
  line-height: 1.5;
  color: #1e293b;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  resize: vertical;
  transition: border-color 150ms, background 150ms, box-shadow 150ms;
  box-sizing: border-box;
}

.template-textarea:focus {
  outline: none;
  border-color: #3b82f6;
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.template-textarea::placeholder {
  color: #94a3af;
}

/* Variable Hint */
.var-hint {
  font-size: 11px;
  color: #94a3af;
  margin-top: 6px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.var-hint code {
  background: #f1f5f9;
  padding: 1px 5px;
  border-radius: 4px;
  font-family: 'SF Mono', Monaco, monospace;
  font-size: 11px;
  color: #3b82f6;
}

/* Action Button */
.action-btn {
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
  transition: color 150ms, background 150ms;
}

.action-btn:hover {
  color: #3b82f6;
  background: #eff6ff;
}

.action-btn.danger:hover {
  color: #ef4444;
  background: #fef2f2;
}

/* Responsive */
@media (max-width: 680px) {
  .page-container {
    padding: 20px 16px;
  }

  .api-key-item {
    flex-wrap: wrap;
  }

  .key-input-wrapper {
    width: 100%;
    order: 2;
    margin-top: 8px;
  }

  .delete-btn {
    order: 3;
    margin-left: auto;
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/pages/options/options.css
git commit -m "feat(T012): add options CSS styles"
```

---

## Chunk 6: T012 Options UI - Component Implementation

Implement Options.tsx with API Keys and Prompt Templates CRUD.

**Files:**
- Modify: `src/pages/options/Options.tsx`
- Modify: `src/pages/options/index.css`
- Modify: `src/pages/options/index.tsx` (add options.css import)
- Test: `src/pages/options/Options.test.tsx`

- [ ] **Step 1: Update index.css for Options page**

```css
/* src/pages/options/index.css */
body {
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  background: #f8fafc;
}
```

- [ ] **Step 2: Update index.tsx to import options.css**

```tsx
// src/pages/options/index.tsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import Options from '@pages/options/Options';
import '@pages/options/index.css';
import '@pages/options/options.css';

function init() {
  const rootContainer = document.querySelector('#__root');
  if (!rootContainer) throw new Error("Can't find Options root element");
  const root = createRoot(rootContainer);
  root.render(<Options />);
}

init();
```

- [ ] **Step 3: Write Options test**

```tsx
// src/pages/options/Options.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import Options from './Options';

// Mock chrome.storage
const mockStorage = {
  apiKeys: [{ id: '1', provider: 'DeepSeek', key: 'test-key' }],
  prompts: [
    { id: '1', name: 'Summary', content: 'Summarize: {{text}}', createdAt: 0, updatedAt: 0 },
  ],
  selectedProvider: 'DeepSeek',
  selectedPromptId: '1',
};

vi.mock('chrome', () => ({
  storage: {
    local: {
      get: vi.fn((keys, cb) => cb(mockStorage)),
      set: vi.fn(),
    },
  },
}));

describe('Options', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders API Keys section', () => {
    render(<Options />);
    expect(screen.getByText(/api keys/i)).toBeInTheDocument();
  });

  it('renders Prompt Templates section', () => {
    render(<Options />);
    expect(screen.getByText(/prompt templates/i)).toBeInTheDocument();
  });

  it('renders existing API keys', () => {
    render(<Options />);
    expect(screen.getByDisplayValue('DeepSeek')).toBeInTheDocument();
  });

  it('renders existing prompts', () => {
    render(<Options />);
    expect(screen.getByText('Summary')).toBeInTheDocument();
  });
});
```

- [ ] **Step 4: Run test to verify it fails (no implementation yet)**

Run: `npm run test:run -- src/pages/options/Options.test.tsx`
Expected: FAIL - Options component not implemented

- [ ] **Step 5: Implement Options.tsx**

```tsx
// src/pages/options/Options.tsx
import React, { useState, useEffect } from 'react';
import '@pages/options/options.css';
import type { APIKeyItem, PromptTemplate, StorageSchema } from '@pages/background/storage.types';
import { DEFAULT_PROMPTS, PROVIDERS } from '@pages/background/storage.types';
import type { APIConfig } from '@pages/background/config';

const STORAGE_KEYS: (keyof StorageSchema)[] = ['apiKeys', 'prompts', 'selectedProvider', 'selectedPromptId'];

// SVG Icons
const KeyIcon = () => (
  <svg className="section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
  </svg>
);

const PlusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

const EditIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const XIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

export default function Options() {
  const [apiKeys, setApiKeys] = useState<APIKeyItem[]>([]);
  const [prompts, setPrompts] = useState<PromptTemplate[]>(DEFAULT_PROMPTS);
  const [keyValidation, setKeyValidation] = useState<Record<string, 'valid' | 'invalid' | 'testing'>>({});

  useEffect(() => {
    chrome.storage.local.get(STORAGE_KEYS, (result) => {
      if (result.apiKeys?.length) setApiKeys(result.apiKeys);
      if (result.prompts?.length) setPrompts(result.prompts);
    });
  }, []);

  const saveToStorage = (updates: Partial<StorageSchema>) => {
    chrome.storage.local.set(updates);
  };

  const handleAddApiKey = () => {
    const newKey: APIKeyItem = {
      id: `key-${Date.now()}`,
      provider: PROVIDERS[0],
      key: '',
    };
    const updated = [...apiKeys, newKey];
    setApiKeys(updated);
    saveToStorage({ apiKeys: updated });
  };

  const handleUpdateApiKey = (id: string, field: 'provider' | 'key', value: string) => {
    const updated = apiKeys.map((k) => (k.id === id ? { ...k, [field]: value } : k));
    setApiKeys(updated);
    saveToStorage({ apiKeys: updated });
  };

  const handleDeleteApiKey = (id: string) => {
    const updated = apiKeys.filter((k) => k.id !== id);
    setApiKeys(updated);
    saveToStorage({ apiKeys: updated });
  };

  const handleTestApiKey = async (id: string, provider: string, key: string) => {
    if (!key) return;
    setKeyValidation((prev) => ({ ...prev, [id]: 'testing' }));

    try {
      // Simple test: call the API with a minimal request
      const config: APIConfig = {
        baseURL: provider === 'DeepSeek' ? 'https://api.deepseek.com' : 'https://api.openai.com',
        apiKey: key,
        model: provider === 'DeepSeek' ? 'deepseek-chat' : 'gpt-3.5-turbo',
        maxTokens: 10,
        temperature: 0.7,
        systemPrompt: 'test',
      };

      const response = await fetch(`${config.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: config.model,
          messages: [{ role: 'user', content: 'test' }],
          max_tokens: 10,
        }),
      });

      setKeyValidation((prev) => ({ ...prev, [id]: response.ok ? 'valid' : 'invalid' }));
    } catch {
      setKeyValidation((prev) => ({ ...prev, [id]: 'invalid' }));
    }
  };

  const handleAddPrompt = () => {
    const newPrompt: PromptTemplate = {
      id: `prompt-${Date.now()}`,
      name: 'New Template',
      content: '{{text}}',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const updated = [...prompts, newPrompt];
    setPrompts(updated);
    saveToStorage({ prompts: updated });
  };

  const handleUpdatePrompt = (id: string, field: 'name' | 'content', value: string) => {
    const updated = prompts.map((p) =>
      p.id === id ? { ...p, [field]: value, updatedAt: Date.now() } : p
    );
    setPrompts(updated);
    saveToStorage({ prompts: updated });
  };

  const handleDeletePrompt = (id: string) => {
    const updated = prompts.filter((p) => p.id !== id);
    setPrompts(updated);
    saveToStorage({ prompts: updated });
  };

  return (
    <div className="page-container">
      {/* API Keys Section */}
      <section className="section-card">
        <div className="section-header">
          <div className="section-title">
            <KeyIcon />
            API Keys
          </div>
          <button className="add-btn" onClick={handleAddApiKey}>
            <PlusIcon />
            Add new key
          </button>
        </div>

        {apiKeys.map((item) => (
          <div key={item.id} className="api-key-item">
            <select
              className="key-input"
              value={item.provider}
              onChange={(e) => handleUpdateApiKey(item.id, 'provider', e.target.value)}
              aria-label="Provider"
            >
              {PROVIDERS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <div className="key-input-wrapper">
              <input
                type="password"
                className="key-input"
                value={item.key}
                onChange={(e) => handleUpdateApiKey(item.id, 'key', e.target.value)}
                onBlur={() => handleTestApiKey(item.id, item.provider, item.key)}
                placeholder="Enter API key..."
                aria-label="API Key"
              />
            </div>
            <div className={`key-status ${keyValidation[item.id] || ''}`}>
              {keyValidation[item.id] === 'valid' && <CheckIcon />}
              {keyValidation[item.id] === 'invalid' && <XIcon />}
            </div>
            <button
              className="delete-btn"
              onClick={() => handleDeleteApiKey(item.id)}
              aria-label="Delete API key"
            >
              <TrashIcon />
            </button>
          </div>
        ))}
      </section>

      {/* Prompt Templates Section */}
      <section className="section-card">
        <div className="section-header">
          <div className="section-title">
            <KeyIcon />
            Prompt Templates
          </div>
          <button className="add-btn" onClick={handleAddPrompt}>
            <PlusIcon />
            Add template
          </button>
        </div>

        {prompts.map((prompt) => (
          <div key={prompt.id} className="template-item">
            <div className="template-header">
              <input
                type="text"
                className="template-name"
                value={prompt.name}
                onChange={(e) => handleUpdatePrompt(prompt.id, 'name', e.target.value)}
                aria-label="Template name"
              />
              <div className="template-actions">
                <button
                  className="action-btn danger"
                  onClick={() => handleDeletePrompt(prompt.id)}
                  aria-label="Delete template"
                >
                  <TrashIcon />
                </button>
              </div>
            </div>
            <textarea
              className="template-textarea"
              value={prompt.content}
              onChange={(e) => handleUpdatePrompt(prompt.id, 'content', e.target.value)}
              placeholder="Enter prompt template..."
              aria-label="Template content"
            />
            <div className="var-hint">
              Variables: <code>{'{{text}}'}</code> - your selected content
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm run test:run -- src/pages/options/Options.test.tsx`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/pages/options/Options.tsx src/pages/options/Options.test.tsx src/pages/options/index.css src/pages/options/index.tsx
git commit -m "feat(T012): implement Options UI with API keys and prompt templates management"
```

---

## Chunk 7: Final Integration & Build Verification

Ensure everything builds correctly and update feature-task-list.json.

**Files:**
- Modify: `feature-task-list.json:70-82`
- Test: Build verification

- [ ] **Step 1: Update feature-task-list.json status**

Mark T011 and T012 as passed:

```json
{
  "id": "T011",
  "description": "Popup UI：实现当前页笔记概览列表、一键导出 Markdown 文件",
  "status": "passed",
  "priority": "high",
  "dependencies": ["T010", "T014"]
},
{
  "id": "T012",
  "description": "Options UI：API Key 设置、自定义 Prompt 模板管理",
  "status": "passed",
  "priority": "medium",
  "dependencies": []
}
```

- [ ] **Step 2: Run build to verify**

Run: `npm run build:chrome`
Expected: BUILD SUCCESS

- [ ] **Step 3: Run all tests**

Run: `npm run test:run`
Expected: All tests pass

- [ ] **Step 4: Commit**

```bash
git add feature-task-list.json
git commit -m "feat(T011-T012): complete Popup UI and Options UI implementation"
```

---

## Summary

| Chunk | Task | Files Modified/Created |
|-------|------|------------------------|
| 1 | Storage Types | `storage.types.ts`, `storage.types.test.ts` |
| 2 | Popup CSS | `popup.css` |
| 3 | Popup Component | `Popup.tsx`, `Popup.test.tsx`, `index.tsx`, `index.css` |
| 4 | ExportPreviewModal Light Theme | `ExportPreviewModal.tsx` |
| 5 | Options CSS | `options.css` |
| 6 | Options Component | `Options.tsx`, `Options.test.tsx`, `index.tsx`, `index.css` |
| 7 | Final Integration | `feature-task-list.json` |

**Total: 7 chunks, ~25 steps**
