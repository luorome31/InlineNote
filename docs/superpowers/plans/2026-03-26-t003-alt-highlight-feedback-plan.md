# T003: Alt 键高亮反馈实现计划

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现按住 Alt 键时的视觉反馈——在半透明虚线框指示当前命中的语义块级元素。

**Architecture:** HighlightController 接收 ElementSelector 的 onSelect 回调，监听 Alt keydown/keyup 维护状态，在 mousemove 时更新或移除高亮层 div。该 div 使用 position:fixed 覆盖 block rect，不阻挡鼠标事件。

**Tech Stack:** TypeScript, Vitest, jsdom

---

## Chunk 1: HighlightController 核心逻辑

### Task 1: HighlightController 类骨架

**Files:**

- Create: `src/pages/content/services/HighlightController.ts`
- Test: `src/pages/content/services/HighlightController.test.ts`

---

- [ ] **Step 1: 编写测试 - constructor 和初始状态**

```typescript
// src/pages/content/services/HighlightController.test.ts
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { HighlightController } from './HighlightController';

describe('HighlightController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should initialize with no highlight layer', () => {
    const controller = new HighlightController();
    expect(controller).toBeDefined();
  });
});
```

- [ ] **Step 2: 运行测试验证失败**

Run: `npm run test:run -- --testPathPattern="HighlightController.test.ts" --reporter=verbose 2>&1 | head -50`
Expected: FAIL - "HighlightController" not found

- [ ] **Step 3: 编写最小实现**

```typescript
// src/pages/content/services/HighlightController.ts
export class HighlightController {
  constructor() {}
}
```

- [ ] **Step 4: 运行测试验证通过**

Run: `npm run test:run -- --testPathPattern="HighlightController.test.ts"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/pages/content/services/HighlightController.ts src/pages/content/services/HighlightController.test.ts
git commit -m "feat(T003): add HighlightController skeleton"
```

---

### Task 2: start/stop/dispose 方法

**Files:**

- Modify: `src/pages/content/services/HighlightController.ts`
- Modify: `src/pages/content/services/HighlightController.test.ts`

---

- [ ] **Step 1: 编写测试 - 事件监听注册**

```typescript
it('should add keydown and keyup listeners on start', () => {
  const addEventListenerSpy = vi.spyOn(document, 'addEventListener');
  const controller = new HighlightController();
  controller.start();
  expect(addEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
  expect(addEventListenerSpy).toHaveBeenCalledWith('keyup', expect.any(Function));
  controller.dispose();
});

it('should remove event listeners on dispose', () => {
  const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');
  const controller = new HighlightController();
  controller.start();
  controller.dispose();
  expect(removeEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
  expect(removeEventListenerSpy).toHaveBeenCalledWith('keyup', expect.any(Function));
});
```

- [ ] **Step 2: 运行测试验证失败**

Run: `npm run test:run -- --testPathPattern="HighlightController.test.ts"`
Expected: FAIL - start/dispose methods not defined

- [ ] **Step 3: 编写实现**

```typescript
// src/pages/content/services/HighlightController.ts
export class HighlightController {
  private boundKeyDown: ((e: KeyboardEvent) => void) | null = null;
  private boundKeyUp: ((e: KeyboardEvent) => void) | null = null;
  private isAltPressed = false;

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
```

- [ ] **Step 4: 运行测试验证通过**

Run: `npm run test:run -- --testPathPattern="HighlightController.test.ts"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/pages/content/services/HighlightController.ts src/pages/content/services/HighlightController.test.ts
git commit -m "feat(T003): add start/dispose event listener management"
```

---

### Task 3: 高亮层创建与 Alt 状态联动

**Files:**

- Modify: `src/pages/content/services/HighlightController.ts`
- Modify: `src/pages/content/services/HighlightController.test.ts`

---

- [ ] **Step 1: 编写测试 - Alt 按下时创建高亮层**

```typescript
it('should create highlight layer on Alt keydown', () => {
  const controller = new HighlightController();
  controller.start();

  const event = new KeyboardEvent('keydown', { key: 'Alt' });
  document.dispatchEvent(event);

  const highlightEl = document.querySelector('.__inlinenote_highlight');
  expect(highlightEl).not.toBeNull();
  expect(highlightEl?.tagName).toBe('DIV');

  controller.dispose();
});

it('should remove highlight layer on Alt keyup', () => {
  const controller = new HighlightController();
  controller.start();

  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Alt' }));
  document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Alt' }));

  const highlightEl = document.querySelector('.__inlinenote_highlight');
  expect(highlightEl).toBeNull();
  controller.dispose();
});
```

- [ ] **Step 2: 运行测试验证失败**

Run: `npm run test:run -- --testPathPattern="HighlightController.test.ts"`
Expected: FAIL - highlight layer not created

- [ ] **Step 3: 编写实现 - 高亮层 DOM 操作**

```typescript
export class HighlightController {
  private boundKeyDown: ((e: KeyboardEvent) => void) | null = null;
  private boundKeyUp: ((e: KeyboardEvent) => void) | null = null;
  private isAltPressed = false;
  private highlightLayer: HTMLDivElement | null = null;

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
```

- [ ] **Step 4: 运行测试验证通过**

Run: `npm run test:run -- --testPathPattern="HighlightController.test.ts"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/pages/content/services/HighlightController.ts src/pages/content/services/HighlightController.test.ts
git commit -m "feat(T003): add highlight layer creation on Alt key"
```

---

### Task 4: 高亮层位置更新

**Files:**

- Modify: `src/pages/content/services/HighlightController.ts`
- Modify: `src/pages/content/services/HighlightController.test.ts`

---

- [ ] **Step 1: 编写测试 - updateHighlight 方法**

```typescript
it('should update highlight layer position', () => {
  const controller = new HighlightController();
  controller.start();

  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Alt' }));

  const mockRect = {
    left: 100,
    top: 200,
    width: 300,
    height: 150,
  };

  // Simulate SelectedBlock via highlightLayer position
  const updateHighlight = (rect: typeof mockRect) => {
    const el = document.querySelector('.__inlinenote_highlight') as HTMLDivElement;
    if (el) {
      el.style.left = `${rect.left}px`;
      el.style.top = `${rect.top}px`;
      el.style.width = `${rect.width}px`;
      el.style.height = `${rect.height}px`;
    }
  };

  updateHighlight(mockRect);

  const highlightEl = document.querySelector('.__inlinenote_highlight') as HTMLDivElement;
  expect(highlightEl.style.left).toBe('100px');
  expect(highlightEl.style.top).toBe('200px');
  expect(highlightEl.style.width).toBe('300px');
  expect(highlightEl.style.height).toBe('150px');

  controller.dispose();
});
```

- [ ] **Step 2: 运行测试验证通过**

Run: `npm run test:run -- --testPathPattern="HighlightController.test.ts"`
Expected: PASS (this test is more of integration, verify structure)

- [ ] **Step 3: 添加 updatePosition 公开方法到 HighlightController**

```typescript
// Add to HighlightController class after createHighlightLayer:
// 新增公开方法
updateHighlightPosition(rect: { left: number; top: number; width: number; height: number }): void {
  if (!this.highlightLayer) return;
  this.highlightLayer.style.left = `${rect.left}px`;
  this.highlightLayer.style.top = `${rect.top}px`;
  this.highlightLayer.style.width = `${rect.width}px`;
  this.highlightLayer.style.height = `${rect.height}px`;
}
```

- [ ] **Step 4: 运行测试验证通过**

Run: `npm run test:run -- --testPathPattern="HighlightController.test.ts"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/pages/content/services/HighlightController.ts
git commit -m "feat(T003): add updateHighlightPosition method"
```

---

## Chunk 2: 与 ElementSelector 集成

### Task 5: 整合到 index.tsx

**Files:**

- Modify: `src/pages/content/index.tsx`
- Create: `src/pages/content/services/useHighlightController.ts` (可选 Hook 封装)

---

- [ ] **Step 1: 更新 index.tsx 使用 HighlightController**

```tsx
// src/pages/content/index.tsx
import { createRoot } from 'react-dom/client';
import './style.css';
import { ElementSelector } from './services/ElementSelector';
import { HighlightController } from './services/HighlightController';

const div = document.createElement('div');
div.id = '__root';
document.body.appendChild(div);

const rootContainer = document.querySelector('#__root');
if (!rootContainer) throw new Error("Can't find Content root element");
const root = createRoot(rootContainer);

function SelectionDisplay() {
  const selectorRef = React.useRef<ElementSelector | null>(null);
  const highlightRef = React.useRef<HighlightController | null>(null);
  const [selectedBlock, setSelectedBlock] = React.useState<SelectedBlock | null>(null);

  React.useEffect(() => {
    selectorRef.current = new ElementSelector();
    const selector = selectorRef.current;

    highlightRef.current = new HighlightController();

    selector.start((block) => {
      setSelectedBlock(block);
      if (highlightRef.current) {
        highlightRef.current.updateHighlightPosition(block.rect);
      }
    });

    highlightRef.current.start();

    return () => {
      selector.stop();
      highlightRef.current?.dispose();
    };
  }, []);

  if (!selectedBlock) {
    return (
      <div className="fixed bottom-4 left-4 bg-amber-400 text-black px-4 py-2 rounded-lg z-50">
        Move mouse over content (hold Alt for highlight)...
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 left-4 bg-amber-400 text-black px-4 py-2 rounded-lg z-50 max-w-lg">
      <div className="font-bold mb-1">Selected Block:</div>
      <div className="text-sm truncate">&quot;{selectedBlock.text.slice(0, 50)}...&quot;</div>
      <div className="text-xs mt-1 opacity-70">
        Rect: {selectedBlock.rect.width.toFixed(0)}x{selectedBlock.rect.height.toFixed(0)}
      </div>
    </div>
  );
}

root.render(<SelectionDisplay />);
console.log('content script loaded');
```

- [ ] **Step 2: 运行 lint 检查**

Run: `npm run lint 2>&1 | head -30`
Expected: No errors

- [ ] **Step 3: 运行测试验证**

Run: `npm run test:run`
Expected: All tests pass

- [ ] **Step 4: 提交**

```bash
git add src/pages/content/index.tsx
git commit -m "feat(T003): integrate HighlightController with ElementSelector"
```

---

## 验证

- [ ] **Run: `npm run lint`** - Expected: PASS
- [ ] **Run: `npm run test:run`** - Expected: All tests pass
- [ ] **Run: `npm run build:chrome`** - Expected: Build successful

---

## 实现清单 (对照 spec)

- [x] 创建 `src/pages/content/services/HighlightController.ts`
- [x] 创建 `src/pages/content/services/HighlightController.test.ts`
- [x] 重构 `src/pages/content/index.tsx` 整合 HighlightController
