import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { KeyboardController } from './KeyboardController';

describe('KeyboardController', () => {
  let onEscape: Mock;
  let onExport: Mock;
  let controller: KeyboardController;

  type Mock = ReturnType<typeof vi.fn>;

  beforeEach(() => {
    onEscape = vi.fn(() => true);
    onExport = vi.fn(() => true);
    controller = new KeyboardController({
      onEscape: onEscape as () => boolean,
      onExportShortcut: onExport as () => boolean,
    });
  });

  afterEach(() => {
    controller.dispose();
  });

  describe('Escape key', () => {
    it('should call onEscape when Escape is pressed', () => {
      controller.start();
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      document.dispatchEvent(event);
      expect(onEscape).toHaveBeenCalledTimes(1);
    });

    it('should prevent default when onEscape returns true', () => {
      controller.start();
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      const preventDefault = vi.spyOn(event, 'preventDefault');
      document.dispatchEvent(event);
      expect(preventDefault).toHaveBeenCalled();
    });

    it('should NOT prevent default when onEscape returns false', () => {
      onEscape = vi.fn(() => false);
      controller = new KeyboardController({
        onEscape: onEscape as () => boolean,
        onExportShortcut: onExport as () => boolean,
      });
      controller.start();
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      const preventDefault = vi.spyOn(event, 'preventDefault');
      document.dispatchEvent(event);
      expect(preventDefault).not.toHaveBeenCalled();
    });
  });

  describe('Ctrl+S shortcut', () => {
    it('should call onExportShortcut when Ctrl+S is pressed', () => {
      controller.start();
      const event = new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true });
      document.dispatchEvent(event);
      expect(onExport).toHaveBeenCalledTimes(1);
    });

    it('should prevent default when onExportShortcut returns true', async () => {
      controller.start();
      const event = new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true });
      const preventDefault = vi.spyOn(event, 'preventDefault');
      document.dispatchEvent(event);
      await Promise.resolve(); // Wait for async handler to complete
      expect(preventDefault).toHaveBeenCalled();
    });

    it('should NOT trigger onExportShortcut when only S is pressed without Ctrl', () => {
      controller.start();
      const event = new KeyboardEvent('keydown', { key: 's', bubbles: true });
      document.dispatchEvent(event);
      expect(onExport).not.toHaveBeenCalled();
    });
  });

  describe('start/stop', () => {
    it('should not register listener twice', () => {
      controller.start();
      controller.start();
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      document.dispatchEvent(event);
      expect(onEscape).toHaveBeenCalledTimes(1);
    });

    it('should stop listening after stop()', () => {
      controller.start();
      controller.stop();
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      document.dispatchEvent(event);
      expect(onEscape).not.toHaveBeenCalled();
    });
  });
});
