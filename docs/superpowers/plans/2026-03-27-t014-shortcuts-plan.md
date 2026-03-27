# T014 快捷键体系实施计划

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现快捷键体系：Escape 关闭卡片+清除高亮、Ctrl+S 导出预览模态框

**Architecture:** KeyboardController 统一管理所有键盘事件，ExportPreviewModal 使用 Shadow DOM 渲染预览并触发 Markdown 下载

**Tech Stack:** TypeScript, Shadow DOM, chrome.storage.local

---

## Chunk 1: 类型定义与 HighlightController 扩展

### Task 1: 创建 shortcut.types.ts

**Files:**

- Create: `src/pages/content/types/shortcut.types.ts`

- [ ] **Step 1: 创建类型文件**

```typescript
// src/pages/content/types/shortcut.types.ts

export interface SingleShortcut {
  key: string;
  modifiers: ('alt' | 'ctrl' | 'shift')[];
}

export interface ShortcutConfig {
  createNote: SingleShortcut;
}

export const DEFAULT_SHORTCUTS: ShortcutConfig = {
  createNote: { key: 'click', modifiers: ['alt'] },
};
```

- [ ] **Step 2: 提交**

```bash
git add src/pages/content/types/shortcut.types.ts
git commit -m "feat(T014): add shortcut type definitions"
```

---

### Task 2: 扩展 HighlightController 添加 clearHighlight 公开方法

**Files:**

- Modify: `src/pages/content/services/HighlightController.ts:45-50`

- [ ] **Step 1: 添加 public clearHighlight 方法**

在 `removeHighlightLayer()` 方法后添加：

```typescript
  /**
   * 清除高亮（图层），供外部调用（如 Escape 取消时）
   */
  clearHighlight(): void {
    this.removeHighlightLayer();
  }
```

- [ ] **Step 2: 提交**

```bash
git add src/pages/content/services/HighlightController.ts
git commit -m "feat(T014): add clearHighlight public method"
```

---

## Chunk 2: KeyboardController 实现

### Task 3: 创建 KeyboardController

**Files:**

- Create: `src/pages/content/services/KeyboardController.ts`

- [ ] **Step 1: 编写 KeyboardController 类**

```typescript
// src/pages/content/services/KeyboardController.ts

import type { ShortcutConfig } from '../types/shortcut.types';

export interface KeyboardControllerOptions {
  onEscape: () => void;
  onExportShortcut: () => void;
}

export class KeyboardController {
  private options: KeyboardControllerOptions;
  private boundKeyDown: ((e: KeyboardEvent) => void) | null = null;
  private isModalOpen = false;

  constructor(options: KeyboardControllerOptions) {
    this.options = options;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    // Escape: 关闭卡片/模态框
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.options.onEscape();
      return;
    }

    // Ctrl+S: 导出预览
    if (e.ctrlKey && e.key === 's') {
      e.preventDefault();
      e.stopPropagation();
      this.options.onExportShortcut();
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
```

- [ ] **Step 2: 提交**

```bash
git add src/pages/content/services/KeyboardController.ts
git commit -m "feat(T014): add KeyboardController for keyboard event handling"
```

---

### Task 4: 创建 KeyboardController 测试

**Files:**

- Create: `src/pages/content/services/KeyboardController.test.ts`

- [ ] **Step 1: 编写测试**

```typescript
// src/pages/content/services/KeyboardController.test.ts

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { KeyboardController } from './KeyboardController';

describe('KeyboardController', () => {
  let onEscape: ReturnType<typeof vi.fn>;
  let onExport: ReturnType<typeof vi.fn>;
  let controller: KeyboardController;

  beforeEach(() => {
    onEscape = vi.fn();
    onExport = vi.fn();
    controller = new KeyboardController({
      onEscape,
      onExportShortcut: onExport,
    });
  });

  afterEach(() => {
    controller.dispose();
  });

  describe('Escape key', () => {
    it('should call onEscape when Escape is pressed', () => {
      controller.start();
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      document.dispatchEvent(event);
      expect(onEscape).toHaveBeenCalledTimes(1);
    });

    it('should prevent default Escape behavior', () => {
      controller.start();
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      const preventDefault = vi.spyOn(event, 'preventDefault');
      document.dispatchEvent(event);
      expect(preventDefault).toHaveBeenCalled();
    });
  });

  describe('Ctrl+S shortcut', () => {
    it('should call onExportShortcut when Ctrl+S is pressed', () => {
      controller.start();
      const event = new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true });
      document.dispatchEvent(event);
      expect(onExport).toHaveBeenCalledTimes(1);
    });

    it('should prevent default save behavior', () => {
      controller.start();
      const event = new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true });
      const preventDefault = vi.spyOn(event, 'preventDefault');
      document.dispatchEvent(event);
      expect(preventDefault).toHaveBeenCalled();
    });

    it('should NOT trigger onExportShortcut when only S is pressed without Ctrl', () => {
      controller.start();
      const event = new KeyboardEvent('keydown', { key: 's', bubbles: true });
      document.dispatchEvent(event);
      expect(onExport).not.toHaveBeenCalled();
    });
  });

  describe('start/stop', () => {
    it('should not register listener twice', () => {
      controller.start();
      controller.start();
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      document.dispatchEvent(event);
      expect(onEscape).toHaveBeenCalledTimes(1);
    });

    it('should stop listening after stop()', () => {
      controller.start();
      controller.stop();
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      document.dispatchEvent(event);
      expect(onEscape).not.toHaveBeenCalled();
    });
  });
});
```

- [ ] **Step 2: 运行测试验证**

```bash
npm run test:run -- src/pages/content/services/KeyboardController.test.ts
```

预期：PASS

- [ ] **Step 3: 提交**

```bash
git add src/pages/content/services/KeyboardController.test.ts
git commit -m "test(T014): add KeyboardController unit tests"
```

---

## Chunk 3: ExportPreviewModal 实现

### Task 5: 创建 ExportPreviewModal

**Files:**

- Create: `src/pages/content/components/ExportPreviewModal.tsx`

- [ ] **Step 1: 编写 ExportPreviewModal 组件**

```typescript
// src/pages/content/components/ExportPreviewModal.tsx

import type { NoteData } from '../../background/messageTypes';

export interface ExportPreviewModalOptions {
  notes: NoteData[];
  pageUrl: string;
  pageTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export class ExportPreviewModal {
  private options: ExportPreviewModalOptions;
  private host: HTMLDivElement | null = null;
  private shadow: ShadowRoot | null = null;

  constructor(options: ExportPreviewModalOptions) {
    this.options = options;
  }

  mount(): void {
    if (this.host) return;

    this.host = document.createElement('div');
    this.host.className = '__inlinenote_export_modal_host';
    this.host.style.cssText = 'all: initial; position: fixed; inset: 0; z-index: 2147483647;';

    document.body.appendChild(this.host);
    this.shadow = this.host.attachShadow({ mode: 'open' });
    this.render();
  }

  unmount(): void {
    if (this.host) {
      this.host.remove();
      this.host = null;
      this.shadow = null;
    }
  }

  private render(): void {
    if (!this.shadow) return;

    const style = document.createElement('style');
    style.textContent = `
      .modal-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.6);
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: system-ui, -apple-system, sans-serif;
      }
      .modal-content {
        background: #1a1a2e;
        border-radius: 12px;
        min-width: 400px;
        max-width: 600px;
        max-height: 80vh;
        overflow: auto;
        box-shadow: 0 16px 64px rgba(0, 0, 0, 0.5);
      }
      .modal-header {
        padding: 16px 20px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .modal-title {
        color: #ffd700;
        font-size: 16px;
        font-weight: 600;
      }
      .close-btn {
        background: none;
        border: none;
        color: #888;
        font-size: 24px;
        cursor: pointer;
        padding: 0;
        line-height: 1;
      }
      .close-btn:hover { color: #fff; }
      .modal-body {
        padding: 16px 20px;
        max-height: 400px;
        overflow-y: auto;
      }
      .page-info {
        color: #888;
        font-size: 12px;
        margin-bottom: 12px;
      }
      .note-item {
        background: rgba(255, 255, 255, 0.05);
        border-radius: 8px;
        padding: 12px;
        margin-bottom: 8px;
      }
      .note-item:last-child { margin-bottom: 0; }
      .note-original {
        color: #b0b0b0;
        font-style: italic;
        font-size: 13px;
        margin-bottom: 8px;
        padding-left: 8px;
        border-left: 2px solid #ffd700;
      }
      .note-response {
        color: #d0d0d0;
        font-size: 14px;
      }
      .empty-state {
        color: #888;
        text-align: center;
        padding: 24px;
      }
      .modal-footer {
        padding: 16px 20px;
        border-top: 1px solid rgba(255, 255, 255, 0.1);
        display: flex;
        justify-content: flex-end;
        gap: 12px;
      }
      .btn {
        padding: 8px 20px;
        border-radius: 6px;
        font-size: 14px;
        cursor: pointer;
        border: none;
        transition: opacity 0.2s;
      }
      .btn:hover { opacity: 0.9; }
      .btn-cancel {
        background: rgba(255, 255, 255, 0.1);
        color: #d0d0d0;
      }
      .btn-confirm {
        background: #ffd700;
        color: #1a1a2e;
        font-weight: 600;
      }
    `;

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    const content = document.createElement('div');
    content.className = 'modal-content';

    // Header
    const header = document.createElement('div');
    header.className = 'modal-header';

    const title = document.createElement('span');
    title.className = 'modal-title';
    title.textContent = '导出笔记预览';

    const closeBtn = document.createElement('button');
    closeBtn.className = 'close-btn';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', '关闭');
    closeBtn.addEventListener('click', () => this.options.onCancel());

    header.appendChild(title);
    header.appendChild(closeBtn);

    // Body
    const body = document.createElement('div');
    body.className = 'modal-body';

    const pageInfo = document.createElement('div');
    pageInfo.className = 'page-info';
    pageInfo.textContent = `${this.options.pageTitle} (${this.options.pageUrl})`;
    body.appendChild(pageInfo);

    if (this.options.notes.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = '当前页面暂无笔记';
      body.appendChild(empty);
    } else {
      this.options.notes.forEach((note) => {
        const item = document.createElement('div');
        item.className = 'note-item';

        const original = document.createElement('div');
        original.className = 'note-original';
        original.textContent =
          note.originalText.length > 100
            ? note.originalText.slice(0, 100) + '...'
            : note.originalText;

        const response = document.createElement('div');
        response.className = 'note-response';
        response.textContent =
          note.aiResponse.length > 200 ? note.aiResponse.slice(0, 200) + '...' : note.aiResponse;

        item.appendChild(original);
        item.appendChild(response);
        body.appendChild(item);
      });
    }

    // Footer
    const footer = document.createElement('div');
    footer.className = 'modal-footer';

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn btn-cancel';
    cancelBtn.textContent = '取消';
    cancelBtn.addEventListener('click', () => this.options.onCancel());

    const confirmBtn = document.createElement('button');
    confirmBtn.className = 'btn btn-confirm';
    confirmBtn.textContent = '下载 Markdown';
    confirmBtn.addEventListener('click', () => this.options.onConfirm());

    footer.appendChild(cancelBtn);
    footer.appendChild(confirmBtn);

    content.appendChild(header);
    content.appendChild(body);
    content.appendChild(footer);
    overlay.appendChild(content);

    this.shadow.appendChild(style);
    this.shadow.appendChild(overlay);
  }
}
```

- [ ] **Step 2: 提交**

```bash
git add src/pages/content/components/ExportPreviewModal.tsx
git commit -m "feat(T014): add ExportPreviewModal component with Shadow DOM"
```

---

## Chunk 4: 集成与导出功能

### Task 6: 修改 content/index.tsx 集成 KeyboardController 并实现 Escape/Ctrl+S

**Files:**

- Modify: `src/pages/content/index.tsx`

- [ ] **Step 1: 添加导出相关的导入和状态**

在 `import React from 'react';` 后添加：

```typescript
import { KeyboardController } from './services/KeyboardController';
import { ExportPreviewModal } from './components/ExportPreviewModal';
import type { NoteData } from '../background/messageTypes';
```

在 `let noteCard: NoteCard | null = null;` 后添加：

```typescript
let keyboardController: KeyboardController | null = null;
let exportModal: ExportPreviewModal | null = null;
let currentPageNotes: NoteData[] = [];
```

- [ ] **Step 2: 添加笔记读取函数**

在文件顶部 `createNoteCard` 函数前添加：

```typescript
async function loadPageNotes(): Promise<NoteData[]> {
  return new Promise((resolve) => {
    chrome.storage.local.get(['pageNotes'], (result) => {
      const allNotes = result.pageNotes || {};
      const pageUrl = window.location.href;
      const pageData = allNotes[pageUrl];
      resolve(pageData?.notes || []);
    });
  });
}

function generateMarkdown(notes: NoteData[], pageTitle: string, pageUrl: string): string {
  const header = `# ${pageTitle}\n\nURL: ${pageUrl}\n\n---\n\n`;
  const noteContent = notes
    .map((note) => {
      const date = new Date(note.createdAt).toLocaleString('zh-CN');
      return `## 笔记 (${date})\n\n> ${note.originalText}\n\n${note.aiResponse}\n\n---\n`;
    })
    .join('\n');
  return header + noteContent;
}

function downloadMarkdown(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
```

- [ ] **Step 3: 添加 handleEscape 和 handleExport 函数**

在 `createNoteCard` 函数前添加：

```typescript
function handleEscape(): void {
  // 关闭卡片
  if (noteCard) {
    noteCard.unmount();
    noteCard = null;
  }
  // 关闭导出模态框
  if (exportModal) {
    exportModal.unmount();
    exportModal = null;
  }
  // 清除高亮
  highlightRef.current?.clearHighlight();
  // 清除选中状态
  selectedBlockRef.current = null;
  setSelectedBlock(null);
}

async function handleExportShortcut(): Promise<void> {
  // 如果已打开模态框，先关闭
  if (exportModal) {
    exportModal.unmount();
    exportModal = null;
    return;
  }

  // 读取当前页笔记
  currentPageNotes = await loadPageNotes();

  // 创建导出预览模态框
  exportModal = new ExportPreviewModal({
    notes: currentPageNotes,
    pageUrl: window.location.href,
    pageTitle: document.title || '无标题页面',
    onConfirm: () => {
      const markdown = generateMarkdown(
        currentPageNotes,
        document.title || 'InlineNote 导出',
        window.location.href
      );
      const filename = `inlinenote-${Date.now()}.md`;
      downloadMarkdown(markdown, filename);
      exportModal?.unmount();
      exportModal = null;
    },
    onCancel: () => {
      exportModal?.unmount();
      exportModal = null;
    },
  });
  exportModal.mount();
}
```

- [ ] **Step 4: 修改 SelectionDisplay 的 useEffect，初始化 KeyboardController**

将现有的 useEffect 中 `selectorRef.current.start()` 附近添加：

```typescript
// 初始化 KeyboardController
keyboardController = new KeyboardController({
  onEscape: handleEscape,
  onExportShortcut: handleExportShortcut,
});
keyboardController.start();
```

在 cleanup 函数中添加：

```typescript
keyboardController?.dispose();
keyboardController = null;
```

- [ ] **Step 5: 运行测试验证**

```bash
npm run test:run
```

预期：所有测试 PASS

- [ ] **Step 6: 提交**

```bash
git add src/pages/content/index.tsx
git commit -m "feat(T014): integrate KeyboardController and export functionality"
```

---

## Chunk 5: 进度记录

### Task 7: 更新 feature-task-list.json 并添加进度记录

- [ ] **Step 1: 更新 T014 状态为 passed**

修改 `feature-task-list.json` 中 T014 的 status 为 `"passed"`

- [ ] **Step 2: 创建进度记录**

```bash
# 创建 docs/progress-log/progress-entries/progress-2026-03-27-t014-shortcuts.md
```

- [ ] **Step 3: 提交**

```bash
git add feature-task-list.json docs/progress-log/progress-entries/
git commit -m "docs: mark T014 as passed, add progress record"
```

---

## 验证命令

所有任务完成后，运行：

```bash
npm run test:run
```

确保所有测试通过。
