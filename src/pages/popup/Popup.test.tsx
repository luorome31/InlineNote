import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import Popup from './Popup';

// Mock chrome.storage
const mockStorage = {
  apiKeys: [],
  prompts: [
    { id: '1', name: 'Summary', content: 'Summarize: {{text}}', createdAt: 0, updatedAt: 0 },
    { id: '2', name: 'Translate', content: 'Translate: {{text}}', createdAt: 0, updatedAt: 0 },
  ],
  selectedProvider: 'DeepSeek',
  selectedPromptId: '1',
};

// Mock chrome.tabs
const mockTabs = [{ id: 1, url: 'https://example.com', title: 'Test Page' }];

// Mock notes response
const mockNotes = [
  {
    id: 'note-1',
    originalText: 'Test original text',
    aiResponse: 'Test AI response',
    createdAt: Date.now(),
  },
];

describe('Popup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Setup default mocks
    vi.mocked(chrome.storage.local.get).mockImplementation((keys, callback) => {
      callback(mockStorage);
    });
    vi.mocked(chrome.storage.local.set).mockImplementation((data, callback) => {
      if (callback) callback();
    });
    // Mock chrome.tabs.query
    (chrome.tabs as Record<string, ReturnType<typeof vi.fn>>).query = vi.fn().mockImplementation((query, callback) => {
      if (callback) callback(mockTabs);
    });
    vi.mocked(chrome.tabs.sendMessage).mockImplementation((tabId, message, callback) => {
      if (callback && typeof callback === 'function') {
        callback({ notes: mockNotes });
      }
    });
  });

  it('renders provider and prompt selectors', async () => {
    render(<Popup />);

    await waitFor(() => {
      expect(screen.getByLabelText(/provider/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/prompt template/i)).toBeInTheDocument();
    });
  });

  it('renders export button', async () => {
    render(<Popup />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /export/i })).toBeInTheDocument();
    });
  });

  it('disables export button when no notes selected', async () => {
    // Override the mock to return no notes
    vi.mocked(chrome.tabs.sendMessage).mockImplementation((tabId, message, callback) => {
      if (callback && typeof callback === 'function') {
        callback({ notes: [] });
      }
    });

    render(<Popup />);

    await waitFor(() => {
      const exportBtn = screen.getByRole('button', { name: /export/i });
      expect(exportBtn).toBeDisabled();
    });
  });
});