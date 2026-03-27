// src/pages/background/config.ts

export interface APIConfig {
  baseURL: string;
  apiKey: string;
  model: string;
  maxTokens: number;
  temperature: number;
  systemPrompt: string;
}

export const apiConfig: APIConfig = {
  // ⚠️  TODO: T012 将迁移到 chrome.storage.local
  baseURL: 'https://api.minimaxi.com/v1',
  apiKey: 'sk-cp-JFJ8DDrSQVXW230IUsg_lp5WvtZ4R0mY5y49Fmpm_mfY54Q76vIqx2u1d0xIp0SDOKOcM-cKR3-ZIVByT6DPse1KEMDu2ExL9gMIwsOCk9ar6-xHnHMilRg', // 替换为你的 API Key
  model: 'MiniMax-M2.7-highspeed',
  maxTokens: 1000,
  temperature: 0.7,
  systemPrompt: '你是一个专业的助手，请简洁地解释用户提供的内容。',
};
