export class HighlightController {
  private boundKeyDown: ((e: KeyboardEvent) => void) | null = null;
  private boundKeyUp: ((e: KeyboardEvent) => void) | null = null;
  private isAltPressed = false;
  private highlightLayer: HTMLDivElement | null = null;

  constructor() {}

  private createHighlightLayer(): void {
    if (this.highlightLayer) return;
    this.highlightLayer = document.createElement('div');
    this.highlightLayer.className = '__inlinenote_highlight';
    this.highlightLayer.style.cssText = `
      position: fixed;
      pointer-events: none;
      border: 2px dashed rgba(255, 200, 0, 0.6);
      border-radius: 4px;
      z-index: 2147483647;
      transition: all 0.1s ease;
    `;
    document.body.appendChild(this.highlightLayer);
  }

  updateHighlightPosition(rect: {
    left: number;
    top: number;
    width: number;
    height: number;
  }): void {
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

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Alt') {
      this.isAltPressed = true;
      this.createHighlightLayer();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    if (e.key === 'Alt') {
      this.isAltPressed = false;
      this.removeHighlightLayer();
    }
  }

  start(): void {
    if (this.boundKeyDown) return;
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    document.addEventListener('keydown', this.boundKeyDown);
    document.addEventListener('keyup', this.boundKeyUp);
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
    this.removeHighlightLayer();
    this.isAltPressed = false;
  }
}
