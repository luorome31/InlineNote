# T010 NoteCard UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 NoteCard 从深色渐变背景改为极简透明边框风格，并添加折叠/展开功能

**Architecture:** 重构 NoteCard.ts 的 CSS 样式，移除原文引用区和 Logo，添加折叠状态机。新增 `toggleCollapse()` 和 `isCollapsed()` 公共方法。测试文件新增折叠功能的单元测试。

**Tech Stack:** TypeScript, Vitest, jsdom

---

## Chunk 1: CSS 样式重构（极简风格）

### 涉及的源文件

- `src/pages/content/services/NoteCard.ts` - 重构 CSS 样式

### 验收测试

- `src/pages/content/services/NoteCard.test.ts` - 现有测试应通过

- [ ] **Step 1: 更新 NoteCard.ts CSS 样式**

修改 `src/pages/content/services/NoteCard.ts` 的 `render()` 方法，将 CSS 样式从：

```css
.note-card {
  font-family:
    system-ui,
    -apple-system,
    sans-serif;
  font-size: 14px;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  color: #e0e0e0;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  min-width: 320px;
  max-width: 480px;
  overflow: hidden;
  margin-top: 8px;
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
.close-btn:hover {
  color: #fff;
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
```

改为：

```css
.note-card {
  font-family:
    system-ui,
    -apple-system,
    sans-serif;
  font-size: 14px;
  background: transparent;
  color: #333;
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 8px;
  box-shadow: none;
  min-width: 320px;
  max-width: 420px;
  overflow: hidden;
  margin-top: 8px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 8px;
  min-height: 28px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
}
.toggle-btn,
.close-btn {
  background: none;
  border: none;
  color: #bbb;
  font-size: 14px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  transition:
    color 150ms,
    background 150ms;
  line-height: 1;
}
.toggle-btn:hover,
.close-btn:hover {
  color: #666;
  background: rgba(0, 0, 0, 0.06);
}
.ai-response {
  margin: 0;
  padding: 12px;
  font-size: 14px;
  line-height: 1.6;
  color: #333;
}
.ai-response.loading::after {
  content: '○ ○ ○';
  display: inline-block;
  animation: loading-dots 1.4s infinite;
  color: #999;
  margin-left: 8px;
}
@keyframes loading-dots {
  0%,
  20% {
    content: '○ ○ ○';
  }
  50% {
    content: '● ○ ○';
  }
  70% {
    content: '○ ● ○';
  }
}
.ai-response h1,
.ai-response h2,
.ai-response h3 {
  font-size: 14px;
  font-weight: 600;
  margin: 8px 0 4px;
}
.ai-response p {
  margin: 4px 0;
}
.ai-response code {
  background: rgba(0, 0, 0, 0.06);
  padding: 1px 4px;
  border-radius: 3px;
  font-size: 13px;
}
.ai-response pre {
  background: rgba(0, 0, 0, 0.06);
  padding: 8px;
  border-radius: 4px;
  overflow-x: auto;
  font-size: 12px;
}
.note-card.collapsed .card-body {
  display: none;
}
```

- [ ] **Step 2: 更新 render() 方法的 DOM 结构**

在 `src/pages/content/services/NoteCard.ts` 的 `render()` 方法中：

1. 移除 `.logo` 元素和 `originalText` 引用区
2. 将 `.close-btn` 的文字从 `×` 改为 `✕`
3. 添加 `.toggle-btn` 元素（位于 close-btn 旁边）
4. 移除 `.original-text` 元素
5. 更新 `.ai-response` 的初始内容从 `"等待 AI 回复..."` 改为空字符串（加载动画由 CSS 处理）
6. header 只包含 `close-btn` 和 `toggle-btn`

```typescript
const header = document.createElement('div');
header.className = 'card-header';

const toggleBtn = document.createElement('button');
toggleBtn.className = 'toggle-btn';
toggleBtn.textContent = '▾';
toggleBtn.setAttribute('aria-label', 'Toggle collapse');

const closeBtn = document.createElement('button');
closeBtn.className = 'close-btn';
closeBtn.textContent = '✕';
closeBtn.setAttribute('aria-label', 'Close note');
closeBtn.addEventListener('click', () => {
  this.options.onClose?.();
  this.unmount();
});

header.appendChild(toggleBtn);
header.appendChild(closeBtn);

const body = document.createElement('div');
body.className = 'card-body';

const aiResponse = document.createElement('div');
aiResponse.className = 'ai-response loading';
```

- [ ] **Step 3: 添加折叠/展开逻辑**

在 `NoteCard` 类中添加：

```typescript
private _collapsed: boolean = false;

toggleCollapse(): void {
  if (!this.host) return;
  this._collapsed = !this._collapsed;
  if (this._collapsed) {
    this.host.classList.add('collapsed');
  } else {
    this.host.classList.remove('collapsed');
  }
  // Update toggle button icon
  const toggleBtn = this.shadow?.querySelector('.toggle-btn');
  if (toggleBtn) {
    toggleBtn.textContent = this._collapsed ? '▴' : '▾';
  }
}

isCollapsed(): boolean {
  return this._collapsed;
}
```

同时给 `toggleBtn` 添加点击事件：

```typescript
toggleBtn.addEventListener('click', () => {
  this.toggleCollapse();
});
```

- [ ] **Step 4: 更新 appendAIResponse 方法**

移除占位符文字检测逻辑，因为现在用 CSS loading 动画：

```typescript
appendAIResponse(chunk: string): void {
  if (!this.shadow) return;
  const aiResponse = this.shadow.querySelector('.ai-response');
  if (aiResponse) {
    aiResponse.textContent = (aiResponse.textContent || '') + chunk;
  }
}
```

- [ ] **Step 5: 更新 finalizeAIResponse 方法**

移除 loading 类：

```typescript
finalizeAIResponse(): void {
  if (!this.shadow) return;
  const aiResponse = this.shadow.querySelector('.ai-response');
  if (aiResponse) {
    aiResponse.classList.remove('loading');
    aiResponse.classList.add('completed');
  }
}
```

- [ ] **Step 6: 运行测试验证**

```bash
npm run test:run
```

预期：现有测试应通过（由于 CSS 和 DOM 结构变更，部分选择器如 `.logo`、`.original-text` 将找不到元素而失败，这些是预期行为，将在 Chunk 2 中更新测试）

---

## Chunk 2: 更新单元测试

### 涉及的测试文件

- `src/pages/content/services/NoteCard.test.ts`

- [ ] **Step 1: 移除 logo 和 original-text 相关测试**

删除以下测试用例：

- `should display logo text` (如有)

- [ ] **Step 2: 添加折叠/展开测试**

```typescript
it('should have toggle button with collapse icon', () => {
  const target = document.querySelector('#test-target') as HTMLElement;
  const card = new NoteCard({
    originalText: 'Test text',
    targetElement: target,
  });
  card.mount();

  const toggleBtn = card.getShadowRoot()?.querySelector('.toggle-btn');
  expect(toggleBtn?.textContent).toBe('▾');
});

it('should start with isCollapsed() returning false', () => {
  const target = document.querySelector('#test-target') as HTMLElement;
  const card = new NoteCard({
    originalText: 'Test text',
    targetElement: target,
  });
  card.mount();

  expect(card.isCollapsed()).toBe(false);
});

it('should toggle collapse state when toggleCollapse() is called', () => {
  const target = document.querySelector('#test-target') as HTMLElement;
  const card = new NoteCard({
    originalText: 'Test text',
    targetElement: target,
  });
  card.mount();

  card.toggleCollapse();
  expect(card.isCollapsed()).toBe(true);

  card.toggleCollapse();
  expect(card.isCollapsed()).toBe(false);
});

it('should hide card body when collapsed', () => {
  const target = document.querySelector('#test-target') as HTMLElement;
  const card = new NoteCard({
    originalText: 'Test text',
    targetElement: target,
  });
  card.mount();

  card.toggleCollapse();

  const cardBody = card.getShadowRoot()?.querySelector('.card-body') as HTMLElement;
  expect(cardBody).toBeDefined();
  expect(cardBody.offsetHeight).toBe(0); // Verify it's actually hidden
});

it('should add .collapsed class to host element when collapsed', () => {
  const target = document.querySelector('#test-target') as HTMLElement;
  const card = new NoteCard({
    originalText: 'Test text',
    targetElement: target,
  });
  card.mount();

  const host = target.nextElementSibling as HTMLElement;
  expect(host.classList.contains('collapsed')).toBe(false);

  card.toggleCollapse();
  expect(host.classList.contains('collapsed')).toBe(true);

  card.toggleCollapse();
  expect(host.classList.contains('collapsed')).toBe(false);
});

it('should not affect other cards when one is collapsed', () => {
  const target1 = document.querySelector('#test-target') as HTMLElement;
  const target2 = document.createElement('div');
  target2.id = 'test-target-2';
  document.body.appendChild(target2);

  const card1 = new NoteCard({ originalText: 'First', targetElement: target1 });
  const card2 = new NoteCard({ originalText: 'Second', targetElement: target2 as HTMLElement });

  card1.mount();
  card2.mount();

  card1.toggleCollapse();

  expect(card1.isCollapsed()).toBe(true);
  expect(card2.isCollapsed()).toBe(false); // Should remain unaffected

  // Cleanup
  card1.unmount();
  card2.unmount();
  target2.remove();
});

it('should toggle icon between ▾ and ▴', () => {
  const target = document.querySelector('#test-target') as HTMLElement;
  const card = new NoteCard({
    originalText: 'Test text',
    targetElement: target,
  });
  card.mount();

  const toggleBtn = card.getShadowRoot()?.querySelector('.toggle-btn') as HTMLElement;

  // Initially ▾
  expect(toggleBtn.textContent).toBe('▾');

  // After collapse
  card.toggleCollapse();
  expect(toggleBtn.textContent).toBe('▴');

  // After expand
  card.toggleCollapse();
  expect(toggleBtn.textContent).toBe('▾');
});
```

- [ ] **Step 3: 更新现有测试**

`update ai-response content` 测试目前使用 `innerHTML` 和 `<p>AI 的回复内容</p>` HTML。由于新设计中 `.ai-response` 初始包含 `loading` class，测试应改为验证 textContent：

```typescript
it('should update ai-response content', () => {
  const target = document.querySelector('#test-target') as HTMLElement;
  const card = new NoteCard({
    originalText: 'Test text',
    targetElement: target,
  });

  card.mount();
  card.updateAIResponse('AI response content');

  const aiResponse = card.getShadowRoot()?.querySelector('.ai-response');
  expect(aiResponse?.textContent).toBe('AI response content');
});
```

- [ ] **Step 4: 运行测试验证**

```bash
npm run test:run
```

预期：所有测试通过

---

## Chunk 3: 最终验收

- [ ] **Step 1: 运行完整测试套件**

```bash
npm run test:run
```

预期：所有测试通过

- [ ] **Step 2: 验收标准检查**

对照 `docs/superpowers/specs/2026-03-27-t010-note-card-ui-redesign-design.md` 的验收标准：

- [ ] 卡片不包含任何中文或英文文字（除 Markdown 渲染内容外）
- [ ] 卡片背景为透明
- [ ] 无原文引用区
- [ ] 加载状态显示为动画而非文字
- [ ] 关闭按钮为图标而非文字
- [ ] 折叠/展开图标位于右上角
- [ ] `toggleCollapse()` 和 `isCollapsed()` 单元测试通过

- [ ] **Step 3: 提交代码**

```bash
git add src/pages/content/services/NoteCard.ts src/pages/content/services/NoteCard.test.ts
git commit -m "feat(T010): redesign NoteCard UI with minimalist style and collapsible feature"
```

- [ ] **Step 4: 更新 feature-task-list.json 中 T010 状态**

将 T010 的 status 从 "pending" 改为 "passed"

```bash
git add feature-task-list.json
git commit -m "chore: mark T010 as passed"
```
