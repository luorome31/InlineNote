# T002: Content Script 骨架实现计划

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现 Content Script 文本捕获核心逻辑 - mousemove 监听、elementFromPoint 获取元素、语义块级元素向上遍历

**Architecture:** 使用纯 TypeScript 服务类 + React Hook 封装，核心逻辑与 UI 分离，便于单元测试

**Tech Stack:** TypeScript, React Hooks, Vitest + jsdom

---

## Chunk 1: 类型定义

**Files:**

- Create: `src/pages/content/types/content.types.ts`

- [ ] **Step 1: 创建类型定义文件**

```typescript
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
  'p',
  'div',
  'section',
  'article',
  'blockquote',
  'li',
  'td',
  'th',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'figcaption',
  'figure',
  'pre',
  'address',
] as const;

export const DEFAULT_INTERACTIVE_SELECTORS = [
  'a',
  'button',
  'input',
  'select',
  'textarea',
  'details',
  'summary',
] as const;
```

---

## Chunk 2: ElementSelector 核心服务

**Files:**

- Create: `src/pages/content/services/ElementSelector.ts`
- Test: `src/pages/content/services/ElementSelector.test.ts`

- [ ] **Step 1: 创建 ElementSelector 服务类**

```typescript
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

  constructor(options: ElementSelectorOptions = {}) {
    this.throttleMs = options.throttleMs ?? 16;
    this.minTextLength = options.minTextLength ?? 20;
    this.blockSelectors = [...DEFAULT_BLOCK_SELECTORS];
    this.interactiveSelectors = [...DEFAULT_INTERACTIVE_SELECTORS];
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
   */
  start(onSelect: (block: SelectedBlock) => void): void {
    if (this.boundHandler) return;

    const handler = (e: MouseEvent) => {
      const now = Date.now();
      if (now - this.lastFireTime < this.throttleMs) return;
      this.lastFireTime = now;

      const selected = this.getElementAtPoint(e.clientX, e.clientY);
      if (selected) {
        onSelect(selected);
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
```

- [ ] **Step 2: 运行测试确认类存在**

Run: `npm run test:run -- --reporter=verbose 2>&1 | head -50`
Expected: 测试框架正常运行（暂时会失败因为还没有测试文件）

---

## Chunk 3: useElementSelector Hook

**Files:**

- Create: `src/pages/content/hooks/useElementSelector.ts`

- [ ] **Step 1: 创建 Hook**

```typescript
import { useEffect, useRef, useState, useCallback } from 'react';
import { ElementSelector } from '../services/ElementSelector';
import type { SelectedBlock, ElementSelectorOptions } from '../types/content.types';

export function useElementSelector(options?: ElementSelectorOptions) {
  const selectorRef = useRef<ElementSelector | null>(null);
  const [selectedBlock, setSelectedBlock] = useState<SelectedBlock | null>(null);

  useEffect(() => {
    selectorRef.current = new ElementSelector(options);

    const selector = selectorRef.current;
    selector.start((block) => {
      setSelectedBlock(block);
    });

    return () => {
      selector.stop();
    };
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedBlock(null);
  }, []);

  return {
    selectedBlock,
    clearSelection,
  };
}
```

---

## Chunk 4: 重构 index.tsx

**Files:**

- Modify: `src/pages/content/index.tsx`

- [ ] **Step 1: 重构入口文件使用新架构**

```typescript
import { createRoot } from 'react-dom/client';
import './style.css';
import { useElementSelector } from './hooks/useElementSelector';

const div = document.createElement('div');
div.id = '__root';
document.body.appendChild(div);

const rootContainer = document.querySelector('#__root');
if (!rootContainer) throw new Error("Can't find Content root element");
const root = createRoot(rootContainer);

// Demo component to show the selected block info
function SelectionDisplay() {
  const { selectedBlock } = useElementSelector();

  if (!selectedBlock) {
    return (
      <div className="fixed bottom-4 left-4 bg-amber-400 text-black px-4 py-2 rounded-lg z-50">
        Move mouse over content...
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 left-4 bg-amber-400 text-black px-4 py-2 rounded-lg z-50 max-w-lg">
      <div className="font-bold mb-1">Selected Block:</div>
      <div className="text-sm truncate">"{selectedBlock.text.slice(0, 50)}..."</div>
      <div className="text-xs mt-1 opacity-70">
        Rect: {selectedBlock.rect.width.toFixed(0)}x{selectedBlock.rect.height.toFixed(0)}
      </div>
    </div>
  );
}

root.render(<SelectionDisplay />);

console.log('content script loaded');
```

---

## Chunk 5: 单元测试

**Files:**

- Create: `src/pages/content/services/ElementSelector.test.ts`

- [ ] **Step 1: 创建测试文件**

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ElementSelector } from './ElementSelector';

// Mock getComputedStyle
const mockGetComputedStyle = vi.fn();
const mockGetBoundingClientRect = vi.fn();

// Setup JSDOM environment helpers
function createMockElement(
  tagName: string,
  options: {
    visible?: boolean;
    text?: string;
    interactive?: boolean;
    rect?: { width: number; height: number };
  } = {}
): HTMLElement {
  const el = document.createElement(tagName) as HTMLElement;
  el.textContent = options.text ?? 'Mock element text content for testing';
  el.hidden = false;

  mockGetComputedStyle.mockReturnValue({
    display: options.visible !== false ? 'block' : 'none',
    visibility: 'visible',
    opacity: '1',
    pointerEvents: 'auto',
  });

  mockGetBoundingClientRect.mockReturnValue({
    width: options.rect?.width ?? 100,
    height: options.rect?.height ?? 50,
    top: 0,
    left: 0,
    bottom: 0,
    right: 0,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });

  return el;
}

describe('ElementSelector', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '<div id="test-root"></div>';
  });

  describe('isElementVisible', () => {
    it('should return true for visible elements', () => {
      const selector = new ElementSelector();
      const el = document.createElement('div');

      mockGetComputedStyle.mockReturnValue({
        display: 'block',
        visibility: 'visible',
        opacity: '1',
        pointerEvents: 'auto',
      });

      expect(selector.isElementVisible(el)).toBe(true);
    });

    it('should return false for display:none elements', () => {
      const selector = new ElementSelector();
      const el = document.createElement('div');

      mockGetComputedStyle.mockReturnValue({
        display: 'none',
        visibility: 'visible',
        opacity: '1',
        pointerEvents: 'auto',
      });

      expect(selector.isElementVisible(el)).toBe(false);
    });

    it('should return false for hidden attribute', () => {
      const selector = new ElementSelector();
      const el = document.createElement('div');
      el.hidden = true;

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
```

- [ ] **Step 2: 运行测试**

Run: `npm run test:run -- --reporter=verbose 2>&1`
Expected: 所有测试通过

- [ ] **Step 3: 提交代码**

```bash
git add src/pages/content/types/content.types.ts src/pages/content/services/ElementSelector.ts src/pages/content/hooks/useElementSelector.ts src/pages/content/services/ElementSelector.test.ts src/pages/content/index.tsx
git commit -m "feat(T002): Content Script 骨架 - 文本捕获核心逻辑"
```

---

## Chunk 6: 更新任务状态

- [ ] **Step 1: 更新 feature-task-list.json**

将 T002 状态改为 `"passed"`

- [ ] **Step 2: 添加进度记录**

创建 `docs/progress-log/progress-entries/progress-2026-03-26-t002-content-script-skeleton.md`

- [ ] **Step 3: 提交文档更新**

```bash
git add feature-task-list.json docs/progress-log/progress-entries/progress-2026-03-26-t002-content-script-skeleton.md
git commit -m "docs: 更新 T002 任务状态为 passed"
```
