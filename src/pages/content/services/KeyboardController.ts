// src/pages/content/services/KeyboardController.ts

import type { ShortcutConfig } from '../types/shortcut.types';

export interface KeyboardControllerOptions {
  onEscape: () => void;
  onExportShortcut: () => void;
}

export class KeyboardController {
  private options: KeyboardControllerOptions;
  private boundKeyDown: ((e: KeyboardEvent) => void) | null = null;
  private isModalOpen = false;

  constructor(options: KeyboardControllerOptions) {
    this.options = options;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    // Escape: 关闭卡片/模态框
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.options.onEscape();
      return;
    }

    // Ctrl+S: 导出预览
    if (e.ctrlKey && e.key === 's') {
      e.preventDefault();
      e.stopPropagation();
      this.options.onExportShortcut();
      return;
    }
  }

  start(): void {
    if (this.boundKeyDown) return;
    this.boundKeyDown = this.handleKeyDown.bind(this);
    document.addEventListener('keydown', this.boundKeyDown, { capture: true });
  }

  stop(): void {
    if (this.boundKeyDown) {
      document.removeEventListener('keydown', this.boundKeyDown, { capture: true });
      this.boundKeyDown = null;
    }
  }

  dispose(): void {
    this.stop();
  }
}
