# T004: Shadow DOM 笔记卡片实现计划

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现笔记卡片的 Shadow DOM 注入，在目标语义块元素旁插入使用 Shadow DOM 样式隔离的笔记卡片基础结构。

**Architecture:** NoteCard 类创建 Shadow DOM host 元素，使用 `insertAdjacentElement('afterend')` 插入到目标元素旁。Shadow DOM 内联 CSS 确保样式隔离。卡片包含 header、original-text blockquote、AI 响应区。

**Tech Stack:** TypeScript, Vitest, jsdom, Shadow DOM

---

## Chunk 1: NoteCard 核心实现

### Task 1: NoteCard 类骨架

**Files:**

- Create: `src/pages/content/services/NoteCard.ts`
- Create: `src/pages/content/services/NoteCard.test.ts`

---

- [ ] **Step 1: 编写测试 - constructor 和初始状态**

```typescript
// src/pages/content/services/NoteCard.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { NoteCard } from './NoteCard';

describe('NoteCard', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="test-target"></div>';
  });

  it('should create a NoteCard instance', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      originalText: 'Test text',
      targetElement: target,
    });
    expect(card).toBeDefined();
  });
});
```

- [ ] **Step 2: 运行测试验证失败**

Run: `npm run test:run -- --testPathPattern="NoteCard.test.ts" 2>&1 | head -30`
Expected: FAIL - NoteCard not found

- [ ] **Step 3: 编写最小实现**

```typescript
// src/pages/content/services/NoteCard.ts
export interface NoteCardOptions {
  originalText: string;
  targetElement: HTMLElement;
  onClose?: () => void;
}

export class NoteCard {
  constructor(options: NoteCardOptions) {}
}
```

- [ ] **Step 4: 运行测试验证通过**

Run: `npm run test:run -- --testPathPattern="NoteCard.test.ts"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/pages/content/services/NoteCard.ts src/pages/content/services/NoteCard.test.ts
git commit -m "feat(T004): add NoteCard skeleton"
```

---

### Task 2: mount - 插入 Shadow DOM

**Files:**

- Modify: `src/pages/content/services/NoteCard.ts`
- Modify: `src/pages/content/services/NoteCard.test.ts`

---

- [ ] **Step 1: 编写测试 - mount 创建 Shadow DOM**

```typescript
it('should create shadow root on mount', () => {
  const target = document.querySelector('#test-target') as HTMLElement;
  const card = new NoteCard({
    originalText: 'Test text',
    targetElement: target,
  });

  card.mount();

  const host = target.nextElementSibling as HTMLElement;
  expect(host).not.toBeNull();
  expect(host.className).toBe('__inlinenote_card_host');
  expect(host.shadowRoot).not.toBeNull();
  expect(host.shadowRoot?.mode).toBe('closed');
});

it('should insert card after target element', () => {
  const target = document.querySelector('#test-target') as HTMLElement;
  const card = new NoteCard({
    originalText: 'Test text',
    targetElement: target,
  });

  card.mount();

  const host = target.nextElementSibling as HTMLElement;
  expect(host?.nextElementSibling).toBeNull(); // nothing after host
  expect(target.nextElementSibling).toBe(host);
});
```

- [ ] **Step 2: 运行测试验证失败**

Run: `npm run test:run -- --testPathPattern="NoteCard.test.ts"`
Expected: FAIL - mount method not defined

- [ ] **Step 3: 编写实现 - mount 方法**

```typescript
export class NoteCard {
  private options: NoteCardOptions;
  private host: HTMLDivElement | null = null;
  private shadow: ShadowRoot | null = null;

  constructor(options: NoteCardOptions) {
    this.options = options;
  }

  mount(): void {
    if (this.host) return;

    this.host = document.createElement('div');
    this.host.className = '__inlinenote_card_host';
    this.host.style.cssText = 'all: initial; position: absolute;';

    this.options.targetElement.insertAdjacentElement('afterend', this.host);

    this.shadow = this.host.attachShadow({ mode: 'closed' });
    this.render();
  }

  private render(): void {
    if (!this.shadow) return;

    const style = document.createElement('style');
    style.textContent = `
      .note-card {
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 14px;
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        color: #e0e0e0;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        min-width: 320px;
        max-width: 480px;
        overflow: hidden;
      }
      .card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 16px;
        background: rgba(255, 255, 255, 0.05);
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }
      .logo {
        font-weight: 600;
        color: #ffd700;
      }
      .close-btn {
        background: none;
        border: none;
        color: #888;
        font-size: 20px;
        cursor: pointer;
        padding: 0 4px;
      }
      .original-text {
        margin: 12px 16px;
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border-left: 3px solid #ffd700;
        border-radius: 0 8px 8px 0;
        font-style: italic;
        color: #b0b0b0;
      }
      .ai-response {
        margin: 0 16px 12px;
        padding: 16px;
        background: rgba(255, 255, 255, 0.03);
        border-radius: 8px;
        min-height: 60px;
        color: #d0d0d0;
      }
    `;

    const card = document.createElement('div');
    card.className = 'note-card';
    card.innerHTML = `
      <div class="card-header">
        <span class="logo">InlineNote</span>
        <button class="close-btn">×</button>
      </div>
      <div class="card-body">
        <blockquote class="original-text">${this.escapeHtml(this.options.originalText)}</blockquote>
        <div class="ai-response">等待 AI 回复...</div>
      </div>
    `;

    this.shadow.appendChild(style);
    this.shadow.appendChild(card);

    // Bind close button
    const closeBtn = this.shadow.querySelector('.close-btn');
    closeBtn?.addEventListener('click', () => {
      this.options.onClose?.();
      this.unmount();
    });
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}
```

- [ ] **Step 4: 运行测试验证通过**

Run: `npm run test:run -- --testPathPattern="NoteCard.test.ts"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/pages/content/services/NoteCard.ts src/pages/content/services/NoteCard.test.ts
git commit -m "feat(T004): add NoteCard mount with Shadow DOM"
```

---

### Task 3: unmount - 移除卡片

**Files:**

- Modify: `src/pages/content/services/NoteCard.ts`
- Modify: `src/pages/content/services/NoteCard.test.ts`

---

- [ ] **Step 1: 编写测试 - unmount 移除 DOM**

```typescript
it('should remove host element on unmount', () => {
  const target = document.querySelector('#test-target') as HTMLElement;
  const card = new NoteCard({
    originalText: 'Test text',
    targetElement: target,
  });

  card.mount();
  card.unmount();

  expect(target.nextElementSibling?.className).not.toBe('__inlinenote_card_host');
  expect(document.querySelector('.__inlinenote_card_host')).toBeNull();
});
```

- [ ] **Step 2: 运行测试验证失败**

Run: `npm run test:run -- --testPathPattern="NoteCard.test.ts"`
Expected: FAIL - unmount method not defined

- [ ] **Step 3: 编写实现 - unmount 方法**

```typescript
unmount(): void {
  if (this.host) {
    this.host.remove();
    this.host = null;
    this.shadow = null;
  }
}
```

- [ ] **Step 4: 运行测试验证通过**

Run: `npm run test:run -- --testPathPattern="NoteCard.test.ts"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/pages/content/services/NoteCard.ts
git commit -m "feat(T004): add NoteCard unmount method"
```

---

### Task 4: updateAIResponse - 更新 AI 回复

**Files:**

- Modify: `src/pages/content/services/NoteCard.ts`
- Modify: `src/pages/content/services/NoteCard.test.ts`

---

- [ ] **Step 1: 编写测试 - updateAIResponse**

```typescript
it('should update ai-response content', () => {
  const target = document.querySelector('#test-target') as HTMLElement;
  const card = new NoteCard({
    originalText: 'Test text',
    targetElement: target,
  });

  card.mount();
  card.updateAIResponse('<p>AI 的回复内容</p>');

  const aiResponse = card.getShadowRoot()?.querySelector('.ai-response');
  expect(aiResponse?.innerHTML).toBe('<p>AI 的回复内容</p>');
});
```

- [ ] **Step 2: 运行测试验证失败**

Run: `npm run test:run -- --testPathPattern="NoteCard.test.ts"`
Expected: FAIL - updateAIResponse/getShadowRoot not defined

- [ ] **Step 3: 编写实现**

```typescript
updateAIResponse(html: string): void {
  if (!this.shadow) return;
  const aiResponse = this.shadow.querySelector('.ai-response');
  if (aiResponse) {
    aiResponse.innerHTML = html;
  }
}

getShadowRoot(): ShadowRoot | null {
  return this.shadow;
}
```

- [ ] **Step 4: 运行测试验证通过**

Run: `npm run test:run -- --testPathPattern="NoteCard.test.ts"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/pages/content/services/NoteCard.ts
git commit -m "feat(T004): add updateAIResponse method"
```

---

## Chunk 2: 多卡片与定位验证

### Task 5: 多卡片场景

**Files:**

- Modify: `src/pages/content/services/NoteCard.test.ts`

---

- [ ] **Step 1: 编写测试 - 同一页面多个卡片**

```typescript
it('should handle multiple cards on same page', () => {
  const target1 = document.querySelector('#test-target') as HTMLElement;
  const target2 = document.createElement('div');
  target2.textContent = 'Second target';
  document.body.appendChild(target2);

  const card1 = new NoteCard({
    originalText: 'First text',
    targetElement: target1,
  });

  const card2 = new NoteCard({
    originalText: 'Second text',
    targetElement: target2 as HTMLElement,
  });

  card1.mount();
  card2.mount();

  const hosts = document.querySelectorAll('.__inlinenote_card_host');
  expect(hosts.length).toBe(2);

  card1.unmount();
  expect(document.querySelectorAll('.__inlinenote_card_host').length).toBe(1);

  card2.unmount();
  expect(document.querySelector('.__inlinenote_card_host')).toBeNull();
});
```

- [ ] **Step 2: 运行测试验证通过**

Run: `npm run test:run -- --testPathPattern="NoteCard.test.ts"`
Expected: PASS

- [ ] **Step 3: 提交**

```bash
git add src/pages/content/services/NoteCard.test.ts
git commit -m "test(T004): add multi-card scenario tests"
```

---

## 验证

- [ ] **Run: `npm run lint`** - Expected: PASS
- [ ] **Run: `npm run test:run`** - Expected: All tests pass
- [ ] **Run: `npm run build:chrome`** - Expected: Build successful

---

## 实现清单 (对照 spec)

- [x] 创建 `src/pages/content/services/NoteCard.ts`
- [x] 创建 `src/pages/content/services/NoteCard.test.ts`
- [x] 验证 Shadow DOM 样式隔离
- [x] 验证多卡片场景
