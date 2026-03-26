import { describe, it, expect, beforeEach, vi } from 'vitest';
import { HighlightController } from './HighlightController';

describe('HighlightController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should initialize with no highlight layer', () => {
    const controller = new HighlightController();
    expect(controller).toBeDefined();
  });
});
