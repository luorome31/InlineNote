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

  it('should add keydown and keyup listeners on start', () => {
    const addEventListenerSpy = vi.spyOn(document, 'addEventListener');
    const controller = new HighlightController();
    controller.start();
    expect(addEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
    expect(addEventListenerSpy).toHaveBeenCalledWith('keyup', expect.any(Function));
    controller.dispose();
  });

  it('should remove event listeners on dispose', () => {
    const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');
    const controller = new HighlightController();
    controller.start();
    controller.dispose();
    expect(removeEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
    expect(removeEventListenerSpy).toHaveBeenCalledWith('keyup', expect.any(Function));
  });
});
