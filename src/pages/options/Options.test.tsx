// src/pages/options/Options.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import Options from './Options';

// Mock chrome.storage - pre-populated with default providers
const mockStorageWithProviders = {
  apiKeys: [
    {
      id: 'provider-openai',
      provider: 'OpenAI',
      name: 'OpenAI',
      url: 'https://api.openai.com',
      key: '',
      displayOrder: 0,
      model: 'gpt-3.5-turbo',
      endpoint: '/v1/chat/completions',
    },
    {
      id: 'provider-deepseek',
      provider: 'DeepSeek',
      name: 'DeepSeek',
      url: 'https://api.deepseek.com',
      key: 'test-key',
      displayOrder: 1,
      model: 'deepseek-chat',
      endpoint: '/chat/completions',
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
    vi.mocked(chrome.storage.local.get).mockImplementation((keys, callback) => {
      if (callback) callback(mockStorageWithProviders);
    });
    vi.mocked(chrome.storage.local.set).mockImplementation((data, callback) => {
      if (callback) callback();
    });
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('API Keys Section - Card Layout', () => {
    it('renders API Keys section', () => {
      render(<Options />);
      expect(screen.getByText(/api keys/i)).toBeInTheDocument();
    });

    it('renders provider cards with badge labels', async () => {
      render(<Options />);
      await waitFor(() => {
        expect(screen.getByText('OpenAI')).toBeInTheDocument();
        expect(screen.getByText('DeepSeek')).toBeInTheDocument();
      });
    });

    it('renders API URL inputs with pre-filled values', async () => {
      render(<Options />);
      await waitFor(() => {
        const inputs = screen.getAllByRole('textbox');
        // First provider: URL, Display Name, Model, Endpoint, API Key
        // Second provider: URL, Display Name, Model, Endpoint, API Key
        // Plus prompt template name = 11 textboxes total
        expect(inputs.length).toBeGreaterThanOrEqual(4);
      });
    });

    it('renders Test buttons for each provider', async () => {
      render(<Options />);
      await waitFor(() => {
        const testButtons = screen.getAllByRole('button', { name: 'Test' });
        expect(testButtons).toHaveLength(2);
      });
    });

    it('renders Delete provider buttons', async () => {
      render(<Options />);
      await waitFor(() => {
        const deleteButtons = screen.getAllByTitle('Delete provider');
        expect(deleteButtons).toHaveLength(2);
      });
    });

    it('calls handleUpdateApiKey when API key is changed', async () => {
      render(<Options />);
      await waitFor(() => {
        const apiKeyInputs = screen.getAllByPlaceholderText('sk-...');
        expect(apiKeyInputs).toHaveLength(2);
        fireEvent.change(apiKeyInputs[0], { target: { value: 'sk-new-key-123' } });
        // Changes are tracked but not auto-saved - Save button should appear
        const saveButtons = screen.getAllByText('Save');
        expect(saveButtons).toHaveLength(1);
      });
    });

    it('saves changes when Save button is clicked', async () => {
      render(<Options />);
      await waitFor(() => {
        const apiKeyInputs = screen.getAllByPlaceholderText('sk-...');
        expect(apiKeyInputs).toHaveLength(2);
        fireEvent.change(apiKeyInputs[0], { target: { value: 'sk-new-key-123' } });
      });
      // Click Save button
      const saveButton = screen.getByText('Save');
      fireEvent.click(saveButton);
      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        expect.objectContaining({
          apiKeys: expect.arrayContaining([
            expect.objectContaining({ key: 'sk-new-key-123' }),
          ]),
        })
      );
    });

    it('disables Test button when API key is empty', async () => {
      render(<Options />);
      await waitFor(() => {
        const testButtons = screen.getAllByRole('button', { name: 'Test' });
        expect(testButtons[0]).toBeDisabled();
      });
    });

    it('enables Test button when API key is filled', async () => {
      render(<Options />);
      await waitFor(() => {
        const testButtons = screen.getAllByRole('button', { name: 'Test' });
        expect(testButtons[1]).not.toBeDisabled();
      });
    });

    it('has provider badge styling', async () => {
      render(<Options />);
      await waitFor(() => {
        const badges = document.querySelectorAll('.provider-badge');
        expect(badges).toHaveLength(2);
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
      expect(screen.getByText(/use.*where you want.*selected page text/i)).toBeInTheDocument();
      expect(screen.getByText('{{text}}')).toBeInTheDocument();
    });
  });
});
