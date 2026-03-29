export class HighlightController {
  private boundKeyDown: ((e: KeyboardEvent) => void) | null = null;
  private boundKeyUp: ((e: KeyboardEvent) => void) | null = null;
  private boundBlur: (() => void) | null = null;
  private highlightLayer: HTMLDivElement | null = null;
  private lastRect: { left: number; top: number; width: number; height: number } | null = null;

  constructor() {}

  private createHighlightLayer(): void {
    if (this.highlightLayer) return;
    this.highlightLayer = document.createElement('div');
    this.highlightLayer.className = '__inlinenote_highlight';
    this.highlightLayer.style.cssText = `
      position: fixed;
      pointer-events: none;
      border: 2px dashed rgba(96, 165, 250, 0.6);
      border-radius: 4px;
      z-index: 2147483647;
      transition: all 0.1s ease;
      box-sizing: border-box;
    `;
    document.body.appendChild(this.highlightLayer);

    // Position immediately if we have a cached rect
    if (this.lastRect) {
      this.updateHighlightPosition(this.lastRect);
    }
  }

  updateHighlightPosition(rect: {
    left: number;
    top: number;
    width: number;
    height: number;
  }): void {
    this.lastRect = rect;
    if (!this.highlightLayer) return;
    this.highlightLayer.style.left = `${rect.left}px`;
    this.highlightLayer.style.top = `${rect.top}px`;
    this.highlightLayer.style.width = `${rect.width}px`;
    this.highlightLayer.style.height = `${rect.height}px`;
  }

  private removeHighlightLayer(): void {
    if (this.highlightLayer) {
      this.highlightLayer.remove();
      this.highlightLayer = null;
    }
  }

  /**
   * 清除高亮（图层），供外部调用（如 Escape 取消时）
   */
  clearHighlight(): void {
    this.removeHighlightLayer();
    this.lastRect = null;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Alt') {
      this.createHighlightLayer();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    if (e.key === 'Alt') {
      this.removeHighlightLayer();
    }
  }

  // Handle window blur (e.g., Alt+TAB) - remove highlight if Alt was pressed
  private handleBlur(): void {
    this.removeHighlightLayer();
  }

  start(): void {
    if (this.boundKeyDown) return;
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundBlur = this.handleBlur.bind(this);
    document.addEventListener('keydown', this.boundKeyDown);
    document.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
  }

  dispose(): void {
    if (this.boundKeyDown) {
      document.removeEventListener('keydown', this.boundKeyDown);
      this.boundKeyDown = null;
    }
    if (this.boundKeyUp) {
      document.removeEventListener('keyup', this.boundKeyUp);
      this.boundKeyUp = null;
    }
    if (this.boundBlur) {
      window.removeEventListener('blur', this.boundBlur);
      this.boundBlur = null;
    }
    this.removeHighlightLayer();
  }
}
