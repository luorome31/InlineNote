import { describe, it, expect } from 'vitest';
import { DEFAULT_PROMPTS, PROVIDERS, type PromptTemplate } from './storage.types';

describe('storage.types', () => {
  it('should have valid default prompts', () => {
    expect(DEFAULT_PROMPTS).toHaveLength(2);
    expect(DEFAULT_PROMPTS[0].name).toBe('Summary');
    expect(DEFAULT_PROMPTS[1].name).toBe('Translate');
  });

  it('should have valid providers', () => {
    expect(PROVIDERS).toContain('OpenAI');
    expect(PROVIDERS).toContain('DeepSeek');
    expect(PROVIDERS).toContain('SiliconFlow');
    expect(PROVIDERS).toContain('TogetherAI');
    expect(PROVIDERS).toContain('Ollama');
    expect(PROVIDERS).toContain('Custom');
  });

  it('should have valid prompt template structure', () => {
    const prompt: PromptTemplate = DEFAULT_PROMPTS[0];
    expect(prompt).toHaveProperty('id');
    expect(prompt).toHaveProperty('name');
    expect(prompt).toHaveProperty('content');
    expect(prompt.content).toContain('{{text}}');
  });
});
