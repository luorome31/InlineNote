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

  it('should update highlight layer position', () => {
    const controller = new HighlightController();
    controller.start();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Alt' }));

    const mockRect = {
      left: 100,
      top: 200,
      width: 300,
      height: 150,
    };

    controller.updateHighlightPosition(mockRect);

    const highlightEl = document.querySelector('.__inlinenote_highlight') as HTMLDivElement;
    expect(highlightEl.style.left).toBe('100px');
    expect(highlightEl.style.top).toBe('200px');
    expect(highlightEl.style.width).toBe('300px');
    expect(highlightEl.style.height).toBe('150px');

    controller.dispose();
  });
});
