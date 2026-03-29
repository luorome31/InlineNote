// src/pages/options/Options.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import Options from './Options';

// Mock chrome.storage - data
const mockStorage = {
  apiKeys: [{ id: '1', provider: 'DeepSeek', key: 'test-key' }],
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
  });

  it('renders API Keys section', () => {
    render(<Options />);
    expect(screen.getByText(/api keys/i)).toBeInTheDocument();
  });

  it('renders Prompt Templates section', () => {
    render(<Options />);
    expect(screen.getByText(/prompt templates/i)).toBeInTheDocument();
  });

  it('renders existing API keys', async () => {
    render(<Options />);
    await waitFor(() => {
      const select = screen.getByRole('combobox');
      expect(select).toHaveValue('DeepSeek');
    });
  });

  it('renders existing prompts', async () => {
    render(<Options />);
    await waitFor(() => {
      expect(screen.getByDisplayValue('Summary')).toBeInTheDocument();
    });
  });
});
