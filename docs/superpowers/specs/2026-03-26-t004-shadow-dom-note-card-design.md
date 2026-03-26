# T004: Shadow DOM 笔记卡片设计

## 概述

实现笔记卡片的 Shadow DOM 注入：当用户确认选中内容后（Alt+N 快捷键），在目标语义块元素旁插入笔记卡片，使用 Shadow DOM 实现样式隔离。

## 架构

```
Semantic Block Element
    ↓ insertAdjacentElement('afterend')
<div class="__inlinenote_card_host">  (Shadow DOM host)
    └── #shadow-root (closed mode)
        └── <style> 隔离样式 </style>
        └── <div class="note-card">
            ├── <div class="card-header">
            │   ├── <span class="logo"> InlineNote </span>
            │   └── <button class="close-btn"> × </button>
            ├── <div class="card-body">
            │   ├── <blockquote class="original-text"> 原文引用 </blockquote>
            │   └── <div class="ai-response"> AI 回复占位 </div>
            └── <div class="card-footer">
                └── (预留: 折叠/展开/删除按钮)
```

### 文件结构

```
src/pages/content/
├── services/
│   ├── ElementSelector.ts      # 已有
│   ├── HighlightController.ts   # T003
│   └── NoteCard.ts              # 新增: 笔记卡片渲染
├── components/
│   └── NoteCard.shadow.css     # 新增: Shadow DOM 样式
├── hooks/
│   └── useElementSelector.ts   # 已有
├── index.tsx                   # 重构: 整合 NoteCard
```

## 核心设计

### 1. Shadow DOM Host 元素

```typescript
const host = document.createElement('div');
host.className = '__inlinenote_card_host';
host.style.cssText = 'all: initial; position: absolute;';
targetElement.insertAdjacentElement('afterend', host);

const shadow = host.attachShadow({ mode: 'closed' });
shadow.appendChild(styleEl);
shadow.appendChild(cardEl);
```

### 2. 卡片样式 (Shadow DOM 内联)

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
```

### 3. 插入时机

当前版本仅实现基础插入和渲染结构。插入由外部触发（后续 T014 快捷键体系时整合 `Alt+N` 事件）。

### 4. 样式隔离保证

- Shadow DOM `mode: 'closed'` 防止外部访问
- 所有样式内联在 Shadow root 内
- 不依赖外部 CSS 变量或类名

## 接口设计

```typescript
// src/pages/content/services/NoteCard.ts
export interface NoteCardOptions {
  originalText: string;
  targetElement: HTMLElement;
  onClose?: () => void;
}

export class NoteCard {
  constructor(options: NoteCardOptions);
  mount(): void; // 插入到 DOM
  unmount(): void; // 从 DOM 移除
  updateAIResponse(html: string): void; // 更新 AI 回复
}
```

## 实现清单

- [ ] 创建 `src/pages/content/services/NoteCard.ts`
- [ ] 创建 `src/pages/content/components/NoteCard.shadow.css`
- [ ] 创建 `src/pages/content/services/NoteCard.test.ts`
- [ ] 验证 Shadow DOM 样式隔离
- [ ] 验证多卡片场景（同一页面多个笔记）
- [ ] 验证卡片在滚动后仍正确定位
