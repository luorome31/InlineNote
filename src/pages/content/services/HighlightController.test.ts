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

  it('should create highlight layer on Alt keydown', () => {
    const controller = new HighlightController();
    controller.start();

    const event = new KeyboardEvent('keydown', { key: 'Alt' });
    document.dispatchEvent(event);

    const highlightEl = document.querySelector('.__inlinenote_highlight');
    expect(highlightEl).not.toBeNull();
    expect(highlightEl?.tagName).toBe('DIV');

    controller.dispose();
  });

  it('should remove highlight layer on Alt keyup', () => {
    const controller = new HighlightController();
    controller.start();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Alt' }));
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Alt' }));

    const highlightEl = document.querySelector('.__inlinenote_highlight');
    expect(highlightEl).toBeNull();
    controller.dispose();
  });
});
