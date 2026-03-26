import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ElementSelector } from './ElementSelector';

// Default mock implementations
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const defaultComputedStyle = {
  display: 'block',
  visibility: 'visible',
  opacity: '1',
  pointerEvents: 'auto',
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const defaultRect = {
  width: 100,
  height: 50,
  top: 0,
  left: 0,
  bottom: 50,
  right: 100,
  x: 0,
  y: 0,
  toJSON: () => ({}),
};

describe('ElementSelector', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '<div id="test-root"></div>';
  });

  describe('isElementVisible', () => {
    it('should return true for visible elements', () => {
      const selector = new ElementSelector();
      const el = document.createElement('div');

      // Spy on window.getComputedStyle
      const computedStyleSpy = vi.spyOn(window, 'getComputedStyle').mockReturnValue({
        display: 'block',
        visibility: 'visible',
        opacity: '1',
        pointerEvents: 'auto',
      } as CSSStyleDeclaration);

      // Spy on element.getBoundingClientRect
      const rectSpy = vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
        width: 100,
        height: 50,
        top: 0,
        left: 0,
        bottom: 50,
        right: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect);

      expect(selector.isElementVisible(el)).toBe(true);
      expect(computedStyleSpy).toHaveBeenCalledWith(el);
      expect(rectSpy).toHaveBeenCalled();
    });

    it('should return false for display:none elements', () => {
      const selector = new ElementSelector();
      const el = document.createElement('div');

      vi.spyOn(window, 'getComputedStyle').mockReturnValue({
        display: 'none',
        visibility: 'visible',
        opacity: '1',
        pointerEvents: 'auto',
      } as CSSStyleDeclaration);

      expect(selector.isElementVisible(el)).toBe(false);
    });

    it('should return false for hidden attribute', () => {
      const selector = new ElementSelector();
      const el = document.createElement('div');
      el.hidden = true;

      vi.spyOn(window, 'getComputedStyle').mockReturnValue({
        display: 'block',
        visibility: 'visible',
        opacity: '1',
        pointerEvents: 'auto',
      } as CSSStyleDeclaration);

      vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
        width: 100,
        height: 50,
        top: 0,
        left: 0,
        bottom: 50,
        right: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect);

      expect(selector.isElementVisible(el)).toBe(false);
    });
  });

  describe('isInteractiveElement', () => {
    it('should return true for anchor elements', () => {
      const selector = new ElementSelector();
      const el = document.createElement('a');
      el.href = '#';

      expect(selector.isInteractiveElement(el)).toBe(true);
    });

    it('should return true for button elements', () => {
      const selector = new ElementSelector();
      const el = document.createElement('button');

      expect(selector.isInteractiveElement(el)).toBe(true);
    });

    it('should return false for paragraph elements', () => {
      const selector = new ElementSelector();
      const el = document.createElement('p');

      expect(selector.isInteractiveElement(el)).toBe(false);
    });
  });

  describe('getElementText', () => {
    it('should return trimmed text content', () => {
      const selector = new ElementSelector();
      const el = document.createElement('p');
      el.textContent = '  Hello World  ';

      expect(selector.getElementText(el)).toBe('Hello World');
    });
  });

  describe('findSemanticBlockElement', () => {
    it('should find parent paragraph element', () => {
      const selector = new ElementSelector();
      const p = document.createElement('p');
      p.textContent = 'This is a paragraph with enough text';

      const span = document.createElement('span');
      span.textContent = 'inner text';
      p.appendChild(span);

      document.body.appendChild(p);

      // Spy on window.getComputedStyle
      vi.spyOn(window, 'getComputedStyle').mockReturnValue({
        display: 'block',
        visibility: 'visible',
        opacity: '1',
        pointerEvents: 'auto',
      } as CSSStyleDeclaration);

      // Spy on getBoundingClientRect for the elements
      vi.spyOn(p, 'getBoundingClientRect').mockReturnValue({
        width: 100,
        height: 50,
        top: 0,
        left: 0,
        bottom: 50,
        right: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect);

      vi.spyOn(span, 'getBoundingClientRect').mockReturnValue({
        width: 50,
        height: 20,
        top: 0,
        left: 0,
        bottom: 20,
        right: 50,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect);

      const result = selector.findSemanticBlockElement(span);

      expect(result).toBe(p);
    });

    it('should skip elements with text shorter than minTextLength', () => {
      const selector = new ElementSelector({ minTextLength: 50 });
      const div = document.createElement('div');
      div.textContent = 'Short';

      const span = document.createElement('span');
      span.textContent = 'inner';
      div.appendChild(span);

      document.body.appendChild(div);

      // Spy on window.getComputedStyle
      vi.spyOn(window, 'getComputedStyle').mockReturnValue({
        display: 'block',
        visibility: 'visible',
        opacity: '1',
        pointerEvents: 'auto',
      } as CSSStyleDeclaration);

      vi.spyOn(div, 'getBoundingClientRect').mockReturnValue({
        width: 100,
        height: 50,
        top: 0,
        left: 0,
        bottom: 50,
        right: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect);

      const result = selector.findSemanticBlockElement(span);

      expect(result).toBeNull();
    });
  });

  describe('start/stop', () => {
    it('should add and remove mousemove listener', () => {
      const selector = new ElementSelector();
      const addSpy = vi.spyOn(document, 'addEventListener');
      const removeSpy = vi.spyOn(document, 'removeEventListener');

      selector.start(() => {});
      expect(addSpy).toHaveBeenCalledWith('mousemove', expect.any(Function), { passive: true });

      selector.stop();
      expect(removeSpy).toHaveBeenCalled();
    });

    it('should not add duplicate listeners', () => {
      const selector = new ElementSelector();
      const addSpy = vi.spyOn(document, 'addEventListener');

      selector.start(() => {});
      selector.start(() => {});

      // Should only be called once
      expect(addSpy).toHaveBeenCalledTimes(1);
    });
  });
});
