import {
  type SelectedBlock,
  type ElementSelectorOptions,
  DEFAULT_BLOCK_SELECTORS,
  DEFAULT_INTERACTIVE_SELECTORS,
} from '../types/content.types';

export class ElementSelector {
  private throttleMs: number;
  private minTextLength: number;
  private blockSelectors: string[];
  private interactiveSelectors: string[];
  private lastFireTime = 0;
  private boundHandler: ((e: MouseEvent) => void) | null = null;
  private onSelectCallback: ((block: SelectedBlock) => void) | null = null;

  constructor(options: ElementSelectorOptions = {}) {
    this.throttleMs = options.throttleMs ?? 16;
    this.minTextLength = options.minTextLength ?? 20;
    this.blockSelectors = options.blockSelectors
      ? [...DEFAULT_BLOCK_SELECTORS, ...options.blockSelectors]
      : [...DEFAULT_BLOCK_SELECTORS];
    this.interactiveSelectors = options.interactiveSelectors
      ? [...DEFAULT_INTERACTIVE_SELECTORS, ...options.interactiveSelectors]
      : [...DEFAULT_INTERACTIVE_SELECTORS];
  }

  /**
   * 检查元素是否可见
   */
  isElementVisible(el: HTMLElement): boolean {
    const style = getComputedStyle(el);
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      parseFloat(style.opacity) === 0 ||
      el.hidden ||
      style.pointerEvents === 'none'
    ) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return false;
    }
    return true;
  }

  /**
   * 检查元素是否为交互元素
   */
  isInteractiveElement(el: Element): boolean {
    return this.interactiveSelectors.some((sel) => el.matches(sel) || el.closest(sel) !== null);
  }

  /**
   * 获取元素的文本内容（递归获取纯文本）
   */
  getElementText(el: HTMLElement): string {
    return el.innerText?.trim() ?? el.textContent?.trim() ?? '';
  }

  /**
   * 从给定元素向上遍历，找到最近的语义块级元素
   */
  findSemanticBlockElement(startEl: Element | null): HTMLElement | null {
    let current: Element | null = startEl;

    while (current && current !== document.body) {
      if (!(current instanceof HTMLElement)) {
        current = current.parentElement;
        continue;
      }

      const el = current as HTMLElement;

      // 跳过不可见元素
      if (!this.isElementVisible(el)) {
        current = current.parentElement;
        continue;
      }

      // 跳过交互元素
      if (this.isInteractiveElement(el)) {
        current = current.parentElement;
        continue;
      }

      // 检查是否为块级元素
      const tagName = el.tagName.toLowerCase();
      if (this.blockSelectors.includes(tagName)) {
        const text = this.getElementText(el);
        if (text.length >= this.minTextLength) {
          return el;
        }
      }

      current = current.parentElement;
    }

    return null;
  }

  /**
   * 获取当前鼠标位置下的语义块级元素
   */
  getElementAtPoint(clientX: number, clientY: number): SelectedBlock | null {
    const element = document.elementFromPoint(clientX, clientY);
    if (!element) return null;

    // 向上遍历找块级元素
    const blockElement = this.findSemanticBlockElement(element);
    if (!blockElement) return null;

    const text = this.getElementText(blockElement);
    const rect = blockElement.getBoundingClientRect();

    return {
      element: blockElement,
      text,
      rect,
    };
  }

  /**
   * 开始监听鼠标移动
   * @param onSelect 选中的回调函数，允许后续调用 start() 时更新
   */
  start(onSelect: (block: SelectedBlock) => void): void {
    this.onSelectCallback = onSelect;

    if (this.boundHandler) return;

    const handler = (e: MouseEvent) => {
      if (!this.onSelectCallback) return;

      const now = Date.now();
      if (now - this.lastFireTime < this.throttleMs) return;
      this.lastFireTime = now;

      const selected = this.getElementAtPoint(e.clientX, e.clientY);
      if (selected) {
        this.onSelectCallback(selected);
      }
    };

    this.boundHandler = handler;
    document.addEventListener('mousemove', handler, { passive: true });
  }

  /**
   * 停止监听
   */
  stop(): void {
    if (this.boundHandler) {
      document.removeEventListener('mousemove', this.boundHandler);
      this.boundHandler = null;
    }
  }
}
