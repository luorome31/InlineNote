// src/pages/options/Options.tsx
/* global fetch */
import React, { useState, useEffect } from 'react';
import type { APIKeyItem, PromptTemplate, StorageSchema } from '@pages/background/storage.types';
import {
  DEFAULT_PROMPTS,
  PROVIDER_DEFAULTS,
  isBuiltInProvider,
} from '@pages/background/storage.types';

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

const RefreshIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 2v6h-6M3 12a9 9 0 0 1 15-6.7L21 8M3 22v-6h6M21 12a9 9 0 0 1-15 6.7L3 16" />
  </svg>
);

// 根据 provider 获取默认配置
const getDefaultsForProvider = (provider: string) => {
  return PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS['Custom'];
};

export default function Options() {
  const [apiKeys, setApiKeys] = useState<APIKeyItem[]>([]);
  const [prompts, setPrompts] = useState<PromptTemplate[]>(DEFAULT_PROMPTS);
  const [keyValidation, setKeyValidation] = useState<
    Record<string, 'valid' | 'invalid' | 'testing'>
  >({});
  const [newProvider, setNewProvider] = useState<string>('');
  const [newProviderName, setNewProviderName] = useState<string>('');
  // Track unsaved changes per provider card
  const [unsavedChanges, setUnsavedChanges] = useState<Record<string, boolean>>({});
  // Track unsaved changes per prompt
  const [promptUnsavedChanges, setPromptUnsavedChanges] = useState<Record<string, boolean>>({});

  // Sort providers by displayOrder
  const sortedApiKeys = [...apiKeys].sort((a, b) => a.displayOrder - b.displayOrder);

  // Get list of already added provider names
  const addedProviderNames = apiKeys.map((k) => k.name.toLowerCase());
  // Built-in providers that haven't been added yet
  const availableBuiltIn = ['OpenAI', 'DeepSeek', 'SiliconFlow', 'TogetherAI', 'Ollama'].filter(
    (p) => !addedProviderNames.includes(p.toLowerCase())
  );

  useEffect(() => {
    chrome.storage.local.get(STORAGE_KEYS, (result: Partial<StorageSchema>) => {
      if (Array.isArray(result.apiKeys) && result.apiKeys.length > 0) {
        setApiKeys(result.apiKeys);
      }
      // 不再自动初始化默认provider，让用户自己添加

      if (Array.isArray(result.prompts) && result.prompts.length > 0) {
        setPrompts(result.prompts);
      }
    });
  }, []);

  // Auto-resize prompt textareas on mount
  useEffect(() => {
    const textareas = document.querySelectorAll('.template-textarea');
    textareas.forEach((textarea) => {
      const el = textarea as HTMLTextAreaElement;
      el.style.height = 'auto';
      el.style.height = el.scrollHeight + 'px';
    });
  }, [prompts]);

  const saveToStorage = (updates: Partial<StorageSchema>) => {
    chrome.storage.local.set(updates);
  };

  const handleUpdateApiKey = (
    id: string,
    field: 'key' | 'name' | 'url' | 'model' | 'endpoint',
    value: string
  ) => {
    const updated = apiKeys.map((k) => (k.id === id ? { ...k, [field]: value } : k));
    setApiKeys(updated);
    setUnsavedChanges((prev) => ({ ...prev, [id]: true }));
  };

  const handleSaveProvider = (id: string) => {
    const item = apiKeys.find((k) => k.id === id);
    if (!item) return;
    saveToStorage({ apiKeys });
    setUnsavedChanges((prev) => ({ ...prev, [id]: false }));
  };

  const handleDeleteApiKey = (id: string) => {
    const updated = apiKeys.filter((k) => k.id !== id);
    setApiKeys(updated);
    saveToStorage({ apiKeys: updated });
    setUnsavedChanges((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleResetToDefaults = (id: string, provider: string) => {
    const defaults = getDefaultsForProvider(provider);
    const updated = apiKeys.map((k) =>
      k.id === id
        ? {
            ...k,
            name: defaults.name,
            url: defaults.url,
            model: defaults.model,
            endpoint: defaults.endpoint,
          }
        : k
    );
    setApiKeys(updated);
    setUnsavedChanges((prev) => ({ ...prev, [id]: true }));
  };

  const handleAddProvider = () => {
    if (!newProvider) return;

    let newApiKey: APIKeyItem;

    if (isBuiltInProvider(newProvider)) {
      // Built-in provider with defaults
      const defaults = getDefaultsForProvider(newProvider);
      newApiKey = {
        id: `provider-${newProvider.toLowerCase()}-${Date.now()}`,
        provider: newProvider,
        name: newProviderName || defaults.name,
        url: defaults.url,
        key: '',
        displayOrder: apiKeys.length,
        model: defaults.model,
        endpoint: defaults.endpoint,
      };
    } else {
      // Custom provider with user-defined name
      newApiKey = {
        id: `provider-custom-${Date.now()}`,
        provider: 'Custom',
        name: newProviderName || 'Custom Provider',
        url: '',
        key: '',
        displayOrder: apiKeys.length,
        model: '',
        endpoint: '/v1/chat/completions',
      };
    }

    const updated = [...apiKeys, newApiKey];
    setApiKeys(updated);
    saveToStorage({ apiKeys: updated });
    // Immediately saved, no unsaved changes
    setNewProvider('');
    setNewProviderName('');
  };

  const handleUpdateDisplayOrder = (id: string, value: string) => {
    const order = parseInt(value) || 0;
    const updated = apiKeys.map((k) => (k.id === id ? { ...k, displayOrder: order } : k));
    setApiKeys(updated);
    setUnsavedChanges((prev) => ({ ...prev, [id]: true }));
  };

  const handleTestApiKey = async (
    id: string,
    provider: string,
    url: string,
    key: string,
    model?: string,
    endpoint?: string
  ) => {
    if (!key || !url) return;
    setKeyValidation((prev) => ({ ...prev, [id]: 'testing' }));

    try {
      // 优先使用用户配置的 model/endpoint，否则使用 provider 默认值
      const defaults = getDefaultsForProvider(provider);
      const actualModel = model || defaults.model;
      const actualEndpoint = endpoint || defaults.endpoint;

      const response = await fetch(`${url}${actualEndpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: actualModel,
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
    setPromptUnsavedChanges((prev) => ({ ...prev, [id]: true }));
  };

  const handleSavePrompt = (id: string) => {
    saveToStorage({ prompts });
    setPromptUnsavedChanges((prev) => ({ ...prev, [id]: false }));
  };

  const handleDeletePrompt = (id: string) => {
    const updated = prompts.filter((p) => p.id !== id);
    setPrompts(updated);
    saveToStorage({ prompts: updated });
    setPromptUnsavedChanges((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  return (
    <div className="page-container">
      {/* API Keys Section - Card Layout */}
      <section className="section-card">
        <div className="section-header">
          <div className="section-title">
            <KeyIcon />
            API Keys
          </div>
          <div className="add-provider-row">
            <select
              className="add-provider-select"
              value={newProvider}
              onChange={(e) => {
                setNewProvider(e.target.value);
                // For Custom type, we need a name input
                if (e.target.value === 'Custom') {
                  // User will enter name in the text field
                }
              }}
            >
              <option value="">Select provider to add...</option>
              {availableBuiltIn.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
              <option value="Custom">Custom (user-defined)</option>
            </select>
            {newProvider === 'Custom' && (
              <input
                type="text"
                className="field-input"
                value={newProviderName}
                onChange={(e) => setNewProviderName(e.target.value)}
                placeholder="Provider name..."
                style={{ width: '160px' }}
              />
            )}
            <button
              className="add-btn"
              onClick={handleAddProvider}
              disabled={!newProvider || (newProvider === 'Custom' && !newProviderName.trim())}
            >
              <PlusIcon />
              Add
            </button>
          </div>
        </div>

        <div className="sort-hint">Lower number = higher priority in popup list</div>

        <div className="provider-grid">
          {sortedApiKeys.map((item) => (
            <div key={item.id} className="provider-card">
              <div className="provider-card-header">
                <div className="provider-name-row">
                  <span className="provider-badge">{item.provider}</span>
                  {item.provider === 'Custom' && <span className="custom-badge">Custom</span>}
                  <div className={`key-status ${keyValidation[item.id] || ''}`}>
                    {keyValidation[item.id] === 'valid' && <CheckIcon />}
                    {keyValidation[item.id] === 'invalid' && <XIcon />}
                  </div>
                </div>
                <div className="provider-actions">
                  {unsavedChanges[item.id] && (
                    <button
                      className="save-btn"
                      onClick={() => handleSaveProvider(item.id)}
                      title="Save changes"
                    >
                      Save
                    </button>
                  )}
                  <button
                    className="reset-btn"
                    onClick={() => handleResetToDefaults(item.id, item.provider)}
                    title="Reset to defaults"
                    disabled={item.provider === 'Custom'}
                  >
                    <RefreshIcon />
                  </button>
                  <button
                    className="delete-btn"
                    onClick={() => handleDeleteApiKey(item.id)}
                    title="Delete provider"
                  >
                    <TrashIcon />
                  </button>
                </div>
              </div>

              <div className="provider-card-body">
                <div className="field-group">
                  <label className="field-label">Display Name</label>
                  <input
                    type="text"
                    className="field-input"
                    value={item.name}
                    onChange={(e) => handleUpdateApiKey(item.id, 'name', e.target.value)}
                    placeholder="Display name..."
                  />
                </div>

                <div className="field-group">
                  <label className="field-label">API URL</label>
                  <input
                    type="text"
                    className="field-input"
                    value={item.url}
                    onChange={(e) => handleUpdateApiKey(item.id, 'url', e.target.value)}
                    placeholder="https://api.example.com"
                  />
                </div>

                <div className="field-row">
                  <div className="field-group flex-1">
                    <label className="field-label">Model</label>
                    <input
                      type="text"
                      className="field-input"
                      value={item.model}
                      onChange={(e) => handleUpdateApiKey(item.id, 'model', e.target.value)}
                      placeholder="gpt-3.5-turbo"
                    />
                  </div>
                  <div className="field-group flex-1">
                    <label className="field-label">Endpoint</label>
                    <input
                      type="text"
                      className="field-input"
                      value={item.endpoint}
                      onChange={(e) => handleUpdateApiKey(item.id, 'endpoint', e.target.value)}
                      placeholder="/v1/chat/completions"
                    />
                  </div>
                </div>

                <div className="field-row">
                  <div className="field-group">
                    <label className="field-label">Display Order</label>
                    <input
                      type="number"
                      className="field-input order-input"
                      value={item.displayOrder}
                      onChange={(e) => handleUpdateDisplayOrder(item.id, e.target.value)}
                      min="0"
                    />
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label">API Key</label>
                  <div className="api-key-row">
                    <input
                      type="password"
                      className="field-input api-key-input"
                      value={item.key}
                      onChange={(e) => handleUpdateApiKey(item.id, 'key', e.target.value)}
                      onBlur={() =>
                        handleTestApiKey(
                          item.id,
                          item.provider,
                          item.url,
                          item.key,
                          item.model,
                          item.endpoint
                        )
                      }
                      placeholder="sk-..."
                    />
                    <button
                      className="test-btn"
                      onClick={() =>
                        handleTestApiKey(
                          item.id,
                          item.provider,
                          item.url,
                          item.key,
                          item.model,
                          item.endpoint
                        )
                      }
                      disabled={!item.key || !item.url}
                    >
                      Test
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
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
              <div className="template-name-row">
                <input
                  type="text"
                  className="template-name-input"
                  value={prompt.name}
                  onChange={(e) => handleUpdatePrompt(prompt.id, 'name', e.target.value)}
                  aria-label="Template name"
                  placeholder="Template name..."
                />
                {promptUnsavedChanges[prompt.id] && (
                  <button
                    className="save-btn save-btn-sm"
                    onClick={() => handleSavePrompt(prompt.id)}
                    title="Save changes"
                  >
                    Save
                  </button>
                )}
              </div>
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
              onChange={(e) => {
                handleUpdatePrompt(prompt.id, 'content', e.target.value);
                // Auto-resize
                e.target.style.height = 'auto';
                e.target.style.height = e.target.scrollHeight + 'px';
              }}
              placeholder="Enter prompt template... (use &#123;&#123;text&#125;&#125; for selected content)"
              aria-label="Template content"
              rows={3}
            />
            <div className="var-hint">
              <span className="var-hint-icon" aria-hidden="true">
                ℹ️
              </span>
              Use <code>{'{{text}}'}</code> where you want the selected page text to appear in the
              prompt
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
