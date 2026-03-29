// src/pages/options/Options.tsx
/* global fetch */
import React, { useState, useEffect } from 'react';
import type { APIKeyItem, PromptTemplate, StorageSchema } from '@pages/background/storage.types';
import { DEFAULT_PROMPTS, PROVIDERS } from '@pages/background/storage.types';

const STORAGE_KEYS: (keyof StorageSchema)[] = [
  'apiKeys',
  'prompts',
  'selectedProvider',
  'selectedPromptId',
];

// SVG Icons
const KeyIcon = () => (
  <svg
    className="section-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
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
  const [keyValidation, setKeyValidation] = useState<
    Record<string, 'valid' | 'invalid' | 'testing'>
  >({});

  useEffect(() => {
    chrome.storage.local.get(STORAGE_KEYS, (result: Partial<StorageSchema>) => {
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
      name: '',
      url: '',
      key: '',
      displayOrder: apiKeys.length,
      model: '',
      endpoint: '',
    };
    const updated = [...apiKeys, newKey];
    setApiKeys(updated);
    saveToStorage({ apiKeys: updated });
  };

  const handleUpdateApiKey = (
    id: string,
    field: 'provider' | 'name' | 'url' | 'key' | 'displayOrder' | 'model' | 'endpoint',
    value: string | number
  ) => {
    const updated = apiKeys.map((k) => (k.id === id ? { ...k, [field]: value } : k));
    setApiKeys(updated);
    saveToStorage({ apiKeys: updated });
  };

  const handleDeleteApiKey = (id: string) => {
    const updated = apiKeys.filter((k) => k.id !== id);
    setApiKeys(updated);
    saveToStorage({ apiKeys: updated });
  };

  const handleTestApiKey = async (id: string, provider: string, url: string, key: string) => {
    if (!key) return;
    setKeyValidation((prev) => ({ ...prev, [id]: 'testing' }));

    try {
      // Determine baseURL based on configured URL or provider fallback
      let baseURL: string;
      let endpoint: string;
      let model: string;

      if (url) {
        // Use configured URL with provider defaults
        baseURL = url;
        switch (provider) {
          case 'OpenAI':
            endpoint = '/v1/chat/completions';
            model = 'gpt-3.5-turbo';
            break;
          case 'DeepSeek':
            endpoint = '/chat/completions';
            model = 'deepseek-chat';
            break;
          case 'SiliconFlow':
            endpoint = '/v1/chat/completions';
            model = 'deepseek-chat';
            break;
          case 'TogetherAI':
            endpoint = '/v1/chat/completions';
            model = 'meta-llama/Llama-3-70b-chat';
            break;
          case 'Ollama':
            endpoint = '/api/chat';
            model = 'llama3';
            break;
          case 'Custom':
          default:
            // Custom needs full configuration
            endpoint = '/v1/chat/completions';
            model = 'gpt-3.5-turbo';
            break;
        }
      } else {
        // Use provider defaults
        switch (provider) {
          case 'OpenAI':
            baseURL = 'https://api.openai.com';
            endpoint = '/v1/chat/completions';
            model = 'gpt-3.5-turbo';
            break;
          case 'DeepSeek':
            baseURL = 'https://api.deepseek.com';
            endpoint = '/chat/completions';
            model = 'deepseek-chat';
            break;
          case 'SiliconFlow':
            baseURL = 'https://api.siliconflow.cn';
            endpoint = '/v1/chat/completions';
            model = 'deepseek-chat';
            break;
          case 'TogetherAI':
            baseURL = 'https://api.together.xyz';
            endpoint = '/v1/chat/completions';
            model = 'meta-llama/Llama-3-70b-chat';
            break;
          case 'Ollama':
            baseURL = 'http://localhost:11434';
            endpoint = '/api/chat';
            model = 'llama3';
            break;
          case 'Custom':
          default:
            // Custom requires URL configuration
            setKeyValidation((prev) => ({ ...prev, [id]: 'invalid' }));
            return;
        }
      }

      const response = await fetch(`${baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: model,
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
            <input
              type="text"
              className="key-input"
              value={item.name}
              onChange={(e) => handleUpdateApiKey(item.id, 'name', e.target.value)}
              placeholder="Display name..."
              aria-label="Display name"
            />
            <input
              type="text"
              className="key-input"
              value={item.url}
              onChange={(e) => handleUpdateApiKey(item.id, 'url', e.target.value)}
              onBlur={() => handleTestApiKey(item.id, item.provider, item.url, item.key)}
              placeholder="API URL (e.g., https://api.deepseek.com)..."
              aria-label="API URL"
            />
            <input
              type="text"
              className="key-input"
              value={item.model || ''}
              onChange={(e) => handleUpdateApiKey(item.id, 'model', e.target.value)}
              placeholder="Model (e.g., deepseek-chat)"
              aria-label="Model"
            />
            <input
              type="text"
              className="key-input"
              value={item.endpoint || ''}
              onChange={(e) => handleUpdateApiKey(item.id, 'endpoint', e.target.value)}
              placeholder="Endpoint (e.g., /v1/chat/completions)"
              aria-label="Endpoint"
            />
            <input
              type="number"
              className="key-input"
              value={item.displayOrder}
              onChange={(e) =>
                handleUpdateApiKey(item.id, 'displayOrder', parseInt(e.target.value) || 0)
              }
              placeholder="Order"
              aria-label="Display order"
            />
            <div className="key-input-wrapper">
              <input
                type="password"
                className="key-input"
                value={item.key}
                onChange={(e) => handleUpdateApiKey(item.id, 'key', e.target.value)}
                onBlur={() => handleTestApiKey(item.id, item.provider, item.url, item.key)}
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
