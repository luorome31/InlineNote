// src/pages/options/Options.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import Options from './Options';

// Mock chrome.storage - data with new fields (name, url, displayOrder)
const mockStorage = {
  apiKeys: [
    {
      id: '1',
      provider: 'DeepSeek',
      name: 'DeepSeek Main',
      url: 'https://api.deepseek.com',
      key: 'test-key',
      displayOrder: 2,
    },
    {
      id: '2',
      provider: 'OpenAI',
      name: 'OpenAI Backup',
      url: 'https://api.openai.com',
      key: 'test-key-2',
      displayOrder: 1,
    },
  ],
  prompts: [
    { id: '1', name: 'Summary', content: 'Summarize: {{text}}', createdAt: 0, updatedAt: 0 },
  ],
  selectedProvider: 'DeepSeek',
  selectedPromptId: '1',
};

describe('Options', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Setup chrome.storage.local.get mock
    vi.mocked(chrome.storage.local.get).mockImplementation((keys, callback) => {
      if (callback) callback(mockStorage);
    });
    vi.mocked(chrome.storage.local.set).mockImplementation((data, callback) => {
      if (callback) callback();
    });
    // Mock fetch for API key validation
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('API Keys Section', () => {
    it('renders API Keys section', () => {
      render(<Options />);
      expect(screen.getByText(/api keys/i)).toBeInTheDocument();
    });

    it('renders correct number of API key items', async () => {
      render(<Options />);
      await waitFor(() => {
        const apiKeyItems = screen.getAllByLabelText('Provider');
        expect(apiKeyItems).toHaveLength(2);
      });
    });

    it('renders API keys with provider selects', async () => {
      render(<Options />);
      await waitFor(() => {
        const selects = screen.getAllByRole('combobox');
        expect(selects).toHaveLength(2);
        expect(selects[0]).toHaveValue('DeepSeek');
        expect(selects[1]).toHaveValue('OpenAI');
      });
    });

    it('renders name inputs for API keys', async () => {
      render(<Options />);
      await waitFor(() => {
        const nameInputs = screen.getAllByLabelText('Display name');
        expect(nameInputs).toHaveLength(2);
        expect(nameInputs[0]).toHaveValue('DeepSeek Main');
        expect(nameInputs[1]).toHaveValue('OpenAI Backup');
      });
    });

    it('renders URL inputs for API keys', async () => {
      render(<Options />);
      await waitFor(() => {
        const urlInputs = screen.getAllByLabelText('API URL');
        expect(urlInputs).toHaveLength(2);
        expect(urlInputs[0]).toHaveValue('https://api.deepseek.com');
        expect(urlInputs[1]).toHaveValue('https://api.openai.com');
      });
    });

    it('renders display order inputs for API keys', async () => {
      render(<Options />);
      await waitFor(() => {
        const orderInputs = screen.getAllByLabelText('Display order');
        expect(orderInputs).toHaveLength(2);
        expect(orderInputs[0]).toHaveValue(2);
        expect(orderInputs[1]).toHaveValue(1);
      });
    });

    it('calls handleUpdateApiKey when name is changed', async () => {
      render(<Options />);
      await waitFor(() => {
        const nameInput = screen.getAllByLabelText('Display name')[0];
        fireEvent.change(nameInput, { target: { value: 'Updated Name' } });
        // Storage.set should be called with updated apiKeys
        expect(chrome.storage.local.set).toHaveBeenCalledWith(
          expect.objectContaining({
            apiKeys: expect.arrayContaining([
              expect.objectContaining({ name: 'Updated Name' }),
            ]),
          })
        );
      });
    });

    it('calls handleUpdateApiKey when url is changed', async () => {
      render(<Options />);
      await waitFor(() => {
        const urlInput = screen.getAllByLabelText('API URL')[0];
        fireEvent.change(urlInput, { target: { value: 'https://custom.api.com' } });
        expect(chrome.storage.local.set).toHaveBeenCalled();
      });
    });

    it('calls handleUpdateApiKey when displayOrder is changed', async () => {
      render(<Options />);
      await waitFor(() => {
        const orderInput = screen.getAllByLabelText('Display order')[0];
        fireEvent.change(orderInput, { target: { value: '5' } });
        expect(chrome.storage.local.set).toHaveBeenCalledWith(
          expect.objectContaining({
            apiKeys: expect.arrayContaining([
              expect.objectContaining({ displayOrder: 5 }),
            ]),
          })
        );
      });
    });

    it('renders delete button for each API key', async () => {
      render(<Options />);
      await waitFor(() => {
        const deleteButtons = screen.getAllByRole('button', { name: /delete api key/i });
        expect(deleteButtons).toHaveLength(2);
      });
    });

    it('renders add new key button', () => {
      render(<Options />);
      expect(screen.getByRole('button', { name: /add new key/i })).toBeInTheDocument();
    });

    it('calls handleAddApiKey when add button is clicked', async () => {
      render(<Options />);
      const addButton = screen.getByRole('button', { name: /add new key/i });
      fireEvent.click(addButton);

      await waitFor(() => {
        expect(chrome.storage.local.set).toHaveBeenCalledWith(
          expect.objectContaining({
            apiKeys: expect.arrayContaining([
              expect.objectContaining({
                provider: 'OpenAI',
                name: '',
                url: '',
                key: '',
                displayOrder: 2, // Length of original array
                model: '',
                endpoint: '',
              }),
            ]),
          })
        );
      });
    });
  });

  describe('Prompt Templates Section', () => {
    it('renders Prompt Templates section', () => {
      render(<Options />);
      expect(screen.getByText(/prompt templates/i)).toBeInTheDocument();
    });

    it('renders existing prompts', async () => {
      render(<Options />);
      await waitFor(() => {
        expect(screen.getByDisplayValue('Summary')).toBeInTheDocument();
      });
    });

    it('renders add template button', () => {
      render(<Options />);
      expect(screen.getByRole('button', { name: /add template/i })).toBeInTheDocument();
    });

    it('renders variable hint', () => {
      render(<Options />);
      expect(screen.getByText(/variables/i)).toBeInTheDocument();
      expect(screen.getByText('{{text}}')).toBeInTheDocument();
    });
  });
});
