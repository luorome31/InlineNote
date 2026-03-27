// src/pages/content/services/KeyboardController.ts

export interface KeyboardControllerOptions {
  onEscape: () => boolean;
  onExportShortcut: () => boolean | Promise<boolean>;
}

export class KeyboardController {
  private options: KeyboardControllerOptions;
  private boundKeyDown: ((e: KeyboardEvent) => void) | null = null;

  constructor(options: KeyboardControllerOptions) {
    this.options = options;
  }

  private async handleKeyDown(e: KeyboardEvent): Promise<void> {
    // Escape: 关闭卡片/模态框
    if (e.key === 'Escape') {
      const handled = this.options.onEscape();
      if (handled) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }

    // Ctrl+S: 导出预览
    if (e.ctrlKey && e.key === 's') {
      const handled = await this.options.onExportShortcut();
      if (handled) {
        e.preventDefault();
        e.stopPropagation();
      }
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
