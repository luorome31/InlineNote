// src/pages/background/config.ts

export interface APIConfig {
  baseURL: string;
  apiKey: string;
  model: string;
  maxTokens: number;
  temperature: number;
  systemPrompt: string;
  debug?: boolean;
}

export const apiConfig: APIConfig = {
  // ⚠️  TODO: T012 将迁移到 chrome.storage.local
  baseURL: 'https://api.deepseek.com',
  apiKey: 'YOUR_API_KEY_HERE', // 替换为你的 API Key
  model: 'deepseek-chat',
  maxTokens: 1000,
  temperature: 0.7,
  systemPrompt: '你是一个专业的助手，请简洁地解释用户提供的内容。',
  debug: false,
};
