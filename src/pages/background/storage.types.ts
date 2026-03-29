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
  showThinkContent: boolean;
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
export const PROVIDERS = [
  'OpenAI',
  'DeepSeek',
  'SiliconFlow',
  'TogetherAI',
  'Ollama',
  'Custom',
] as const;
export type Provider = (typeof PROVIDERS)[number];

// Provider 默认配置
export interface ProviderConfig {
  name: string;
  url: string;
  model: string;
  endpoint: string;
}

export const PROVIDER_DEFAULTS: Record<string, ProviderConfig> = {
  OpenAI: {
    name: 'OpenAI',
    url: 'https://api.openai.com',
    model: 'gpt-3.5-turbo',
    endpoint: '/v1/chat/completions',
  },
  DeepSeek: {
    name: 'DeepSeek',
    url: 'https://api.deepseek.com',
    model: 'deepseek-chat',
    endpoint: '/chat/completions',
  },
  SiliconFlow: {
    name: 'SiliconFlow',
    url: 'https://api.siliconflow.cn',
    model: 'deepseek-chat',
    endpoint: '/v1/chat/completions',
  },
  TogetherAI: {
    name: 'TogetherAI',
    url: 'https://api.together.xyz',
    model: 'meta-llama/Llama-3-70b-chat',
    endpoint: '/v1/chat/completions',
  },
  Ollama: {
    name: 'Ollama',
    url: 'http://localhost:11434',
    model: 'llama3',
    endpoint: '/api/chat',
  },
  Custom: {
    name: 'Custom',
    url: '',
    model: '',
    endpoint: '/v1/chat/completions',
  },
};

// 判断是否为内置 provider 类型
export const isBuiltInProvider = (provider: string): boolean => {
  return ['OpenAI', 'DeepSeek', 'SiliconFlow', 'TogetherAI', 'Ollama'].includes(provider);
};
