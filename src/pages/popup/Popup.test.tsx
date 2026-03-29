import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import Popup from './Popup';

// Mock chrome.storage with new APIKeyItem fields
const mockStorageWithApiKeys = {
  apiKeys: [
    {
      id: '1',
      provider: 'DeepSeek',
      name: 'DeepSeek API',
      url: 'https://api.deepseek.com',
      key: 'test-key-deepseek',
      displayOrder: 2,
    },
    {
      id: '2',
      provider: 'OpenAI',
      name: 'OpenAI API',
      url: 'https://api.openai.com',
      key: 'test-key-openai',
      displayOrder: 0,
    },
    {
      id: '3',
      provider: 'Ollama',
      name: 'Local Ollama',
      url: 'http://localhost:11434',
      key: 'test-key-ollama',
      displayOrder: 1,
    },
  ],
  prompts: [
    { id: '1', name: 'Summary', content: 'Summarize: {{text}}', createdAt: 0, updatedAt: 0 },
    { id: '2', name: 'Translate', content: 'Translate: {{text}}', createdAt: 0, updatedAt: 0 },
  ],
  selectedProvider: 'DeepSeek',
  selectedPromptId: '1',
  disabledSites: [],
};

// Mock chrome.storage without apiKeys (fallback to PROVIDERS)
const mockStorageWithoutApiKeys = {
  apiKeys: [],
  prompts: [
    { id: '1', name: 'Summary', content: 'Summarize: {{text}}', createdAt: 0, updatedAt: 0 },
  ],
  selectedProvider: 'DeepSeek',
  selectedPromptId: '1',
  disabledSites: [],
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
    // Mock chrome.tabs.query
    (chrome.tabs as unknown as Record<string, unknown>).query = vi
      .fn()
      .mockImplementation((query: unknown, callback: (tabs: typeof mockTabs) => void) => {
        if (callback) callback(mockTabs);
      });
    (chrome.tabs as unknown as Record<string, unknown>).sendMessage = vi
      .fn()
      .mockImplementation(
        (
          tabId: number,
          message: unknown,
          optionsOrCallback: unknown,
          callback: (response: { notes: typeof mockNotes }) => void
        ) => {
          if (typeof optionsOrCallback === 'function') {
            optionsOrCallback({ notes: mockNotes });
          } else if (callback) {
            callback({ notes: mockNotes });
          }
        }
      );
  });

  describe('Provider Selection', () => {
    it('renders provider selector with sorted providers (by displayOrder)', async () => {
      // Setup mock with apiKeys
      vi.mocked(chrome.storage.local.get).mockImplementation((keys, callback) => {
        callback(mockStorageWithApiKeys);
      });
      vi.mocked(chrome.storage.local.set).mockImplementation((data, callback) => {
        if (callback) callback();
      });

      render(<Popup />);

      await waitFor(() => {
        const providerSelect = screen.getByLabelText(/provider/i) as HTMLSelectElement;
        expect(providerSelect).toBeInTheDocument();

        // OpenAI should be first (displayOrder: 0)
        // Ollama should be second (displayOrder: 1)
        // DeepSeek should be third (displayOrder: 2)
        // Now uses 'id' as value, 'name' as display
        const options = providerSelect.querySelectorAll('option');
        expect(options[0].textContent).toBe('OpenAI API');
        expect(options[0].value).toBe('2'); // id='2' (OpenAI)
        expect(options[1].textContent).toBe('Local Ollama');
        expect(options[1].value).toBe('3'); // id='3' (Ollama)
        expect(options[2].textContent).toBe('DeepSeek API');
        expect(options[2].value).toBe('1'); // id='1' (DeepSeek)
      });
    });

    it('falls back to PROVIDERS array when no apiKeys configured', async () => {
      vi.mocked(chrome.storage.local.get).mockImplementation((keys, callback) => {
        callback(mockStorageWithoutApiKeys);
      });
      vi.mocked(chrome.storage.local.set).mockImplementation((data, callback) => {
        if (callback) callback();
      });

      render(<Popup />);

      await waitFor(() => {
        const providerSelect = screen.getByLabelText(/provider/i) as HTMLSelectElement;
        expect(providerSelect).toBeInTheDocument();

        // Should use default PROVIDERS order: OpenAI, DeepSeek, SiliconFlow, TogetherAI, Ollama, Custom
        // When no apiKeys, we use PROVIDERS array with id=name for fallback
        const options = providerSelect.querySelectorAll('option');
        expect(options[0].textContent).toBe('OpenAI');
        expect(options[0].value).toBe('OpenAI');
        expect(options[1].textContent).toBe('DeepSeek');
        expect(options[1].value).toBe('DeepSeek');
        expect(options[2].textContent).toBe('SiliconFlow');
        expect(options[2].value).toBe('SiliconFlow');
        expect(options[3].textContent).toBe('TogetherAI');
        expect(options[3].value).toBe('TogetherAI');
        expect(options[4].textContent).toBe('Ollama');
        expect(options[4].value).toBe('Ollama');
        expect(options[5].textContent).toBe('Custom');
        expect(options[5].value).toBe('Custom');
      });
    });

    it('renders provider and prompt selectors', async () => {
      vi.mocked(chrome.storage.local.get).mockImplementation((keys, callback) => {
        callback(mockStorageWithApiKeys);
      });
      vi.mocked(chrome.storage.local.set).mockImplementation((data, callback) => {
        if (callback) callback();
      });

      render(<Popup />);

      await waitFor(() => {
        expect(screen.getByLabelText(/provider/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/prompt template/i)).toBeInTheDocument();
      });
    });
  });

  describe('Prompt Template Selection', () => {
    it('renders prompt selector with available templates', async () => {
      vi.mocked(chrome.storage.local.get).mockImplementation((keys, callback) => {
        callback(mockStorageWithApiKeys);
      });
      vi.mocked(chrome.storage.local.set).mockImplementation((data, callback) => {
        if (callback) callback();
      });

      render(<Popup />);

      await waitFor(() => {
        const promptSelect = screen.getByLabelText(/prompt template/i) as HTMLSelectElement;
        expect(promptSelect).toBeInTheDocument();

        const options = promptSelect.querySelectorAll('option');
        expect(options).toHaveLength(2);
        expect(options[0].textContent).toBe('Summary');
        expect(options[1].textContent).toBe('Translate');
      });
    });
  });

  describe('Export Functionality', () => {
    it('renders export button', async () => {
      vi.mocked(chrome.storage.local.get).mockImplementation((keys, callback) => {
        callback(mockStorageWithApiKeys);
      });
      vi.mocked(chrome.storage.local.set).mockImplementation((data, callback) => {
        if (callback) callback();
      });

      render(<Popup />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /export/i })).toBeInTheDocument();
      });
    });

    it('disables export button when no notes selected', async () => {
      vi.mocked(chrome.storage.local.get).mockImplementation((keys, callback) => {
        callback(mockStorageWithApiKeys);
      });
      vi.mocked(chrome.storage.local.set).mockImplementation((data, callback) => {
        if (callback) callback();
      });
      // Override sendMessage to return no notes
      (chrome.tabs as unknown as Record<string, unknown>).sendMessage = vi
        .fn()
        .mockImplementation(
          (
            tabId: number,
            message: unknown,
            optionsOrCallback: unknown,
            callback: (response: { notes: [] }) => void
          ) => {
            if (typeof optionsOrCallback === 'function') {
              optionsOrCallback({ notes: [] });
            } else if (callback) {
              callback({ notes: [] });
            }
          }
        );

      render(<Popup />);

      await waitFor(() => {
        const exportBtn = screen.getByRole('button', { name: /export/i });
        expect(exportBtn).toBeDisabled();
      });
    });
  });

  describe('Site Toggle', () => {
    it('renders site toggle when url is valid', async () => {
      vi.mocked(chrome.storage.local.get).mockImplementation((keys, callback) => {
        callback(mockStorageWithApiKeys);
      });
      vi.mocked(chrome.storage.local.set).mockImplementation((data, callback) => {
        if (callback) callback();
      });

      render(<Popup />);

      await waitFor(() => {
        expect(screen.getByText(/disable on this site/i)).toBeInTheDocument();
      });
    });
  });

  describe('Settings Button', () => {
    it('renders settings button', async () => {
      vi.mocked(chrome.storage.local.get).mockImplementation((keys, callback) => {
        callback(mockStorageWithApiKeys);
      });
      vi.mocked(chrome.storage.local.set).mockImplementation((data, callback) => {
        if (callback) callback();
      });

      render(<Popup />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /settings/i })).toBeInTheDocument();
      });
    });
  });
});
