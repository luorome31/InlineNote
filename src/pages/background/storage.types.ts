// src/pages/background/storage.types.ts

export interface APIKeyItem {
  id: string;
  provider: string;
  name: string;
  url: string;
  key: string;
  displayOrder: number;
  model?: string; // Optional: provider-specific model (e.g., deepseek-chat, gpt-4)
  endpoint?: string; // Optional: custom endpoint path (e.g., /v1/chat/completions)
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
  disabledSites: string[];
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

// Provider 服务商/品牌列表
export const PROVIDERS = ['OpenAI', 'DeepSeek', 'SiliconFlow', 'TogetherAI', 'Ollama', 'Custom'] as const;
export type Provider = (typeof PROVIDERS)[number];
