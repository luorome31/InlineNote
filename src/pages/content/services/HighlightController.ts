export class HighlightController {
  private boundKeyDown: ((e: KeyboardEvent) => void) | null = null;
  private boundKeyUp: ((e: KeyboardEvent) => void) | null = null;
  private isAltPressed = false;

  constructor() {}

  start(): void {
    if (this.boundKeyDown) return;

    this.boundKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        this.isAltPressed = true;
      }
    };

    this.boundKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        this.isAltPressed = false;
      }
    };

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
    this.isAltPressed = false;
  }
}
