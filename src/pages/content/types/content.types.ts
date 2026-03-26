export interface SelectedBlock {
  element: HTMLElement;
  text: string;
  rect: DOMRect;
}

export interface ElementSelectorOptions {
  /** 节流毫秒数，默认 16ms (60fps) */
  throttleMs?: number;
  /** 最小文本长度阈值，默认 20 */
  minTextLength?: number;
  /** 交互元素标签名列表 */
  interactiveSelectors?: string[];
  /** 块级元素标签名列表 */
  blockSelectors?: string[];
}

export const DEFAULT_BLOCK_SELECTORS = [
  'p', 'div', 'section', 'article', 'blockquote', 'li', 'td', 'th',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'figcaption', 'figure', 'pre', 'address'
] as const;

export const DEFAULT_INTERACTIVE_SELECTORS = [
  'a', 'button', 'input', 'select', 'textarea', 'details', 'summary'
] as const;
