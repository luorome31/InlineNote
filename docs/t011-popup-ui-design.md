# T011: Popup UI 设计

## 概述

- **设计关键词**: 极简风、优雅、符合浏览器扩展使用习惯
- **T011 任务**: Popup 弹窗 UI（一键导出 + LLM Provider 选择 + 自定义 Prompt 选择）
- **依赖**: T010 (NoteCard), T014 (快捷键体系)

---

## 1. 设计原则

### 1.1 参考规范

| 规范          | 实施                                   |
| ------------- | -------------------------------------- |
| 极简主义      | 减少视觉元素，清晰的视觉层级           |
| 系统一致性    | 符合 Chrome/Firefox 扩展弹窗的 UX 惯例 |
| 无 emoji 图标 | 使用 SVG (Heroicons/Lucide)            |
| 触摸目标      | 最小 44×44px                           |
| 过渡动画      | 150-300ms ease                         |

### 1.2 文字策略

| 元素     | 处理方式            |
| -------- | ------------------- |
| 页面标题 | 无（弹窗空间宝贵）  |
| 标签文字 | 简洁英文 + 可选图标 |
| 按钮文字 | 简短动词或图标      |

---

## 2. 设计方案

### 2.1 整体外观

**尺寸**: 320px × auto (浏览器扩展标准)

```
┌──────────────────────────────────────┐
│  ┌────────────────────────────────┐  │
│  │  ▼ DeepSeek              ▼    │  │
│  └────────────────────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  Summary                  ▼    │  │
│  └────────────────────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │                                │  │
│  │         ↓ Export              │  │
│  │                                │  │
│  └────────────────────────────────┘  │
│                                      │
│  · · ·                              │
└──────────────────────────────────────┘
```

### 2.2 组件详解

#### 2.2.1 选择器组 (Select Groups)

```
┌──────────────────────────────────────┐
│  Provider                             │
│  ┌────────────────────────────────┐  │
│  │  DeepSeek                   ▼   │  │
│  └────────────────────────────────┘  │
│                                      │
│  Prompt Template                      │
│  ┌────────────────────────────────┐  │
│  │  Summary                    ▼   │  │
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
```

**样式规范**:

```css
.select-group {
  margin-bottom: 16px;
}

.select-label {
  display: block;
  font-size: 11px;
  font-weight: 500;
  color: #64748b; /* slate-500 */
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 6px;
}

.select-input {
  width: 100%;
  padding: 10px 36px 10px 12px;
  font-size: 14px;
  font-weight: 450;
  color: #1e293b; /* slate-800 */
  background-color: #f8fafc; /* slate-50 */
  border: 1px solid #e2e8f0; /* slate-200 */
  border-radius: 8px;
  cursor: pointer;
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 12px center;
  transition:
    border-color 150ms,
    box-shadow 150ms,
    background-color 150ms;
}

.select-input:hover {
  border-color: #94a3af; /* slate-400 */
  background-color: #f1f5f9; /* slate-100 */
}

.select-input:focus {
  outline: none;
  border-color: #3b82f6; /* blue-500 */
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  background-color: #fff;
}
```

#### 2.2.2 导出按钮 (Export Button)

```
┌──────────────────────────────────────┐
│  ┌────────────────────────────────┐  │
│  │                                │  │
│  │          ↙                    │  │
│  │        Export                 │  │
│  │                                │  │
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
```

**样式规范**:

```css
.export-btn {
  width: 100%;
  padding: 14px 20px;
  font-size: 14px;
  font-weight: 500;
  color: #ffffff;
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); /* blue-500 → blue-600 */
  border: none;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  transition:
    transform 150ms,
    box-shadow 150ms,
    opacity 150ms;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.25);
}

.export-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.35);
}

.export-btn:active {
  transform: translateY(0);
  box-shadow: 0 1px 4px rgba(59, 130, 246, 0.2);
}

.export-icon {
  width: 20px;
  height: 20px;
}
```

### 2.3 模态框设计 (导出预览)

点击导出按钮后弹出，**复用 ExportPreviewModal 但需适配浅色主题**。

```
┌────────────────────────────────────────────────────────┐
│ ↙ Export Preview                               [×]     │
├────────────────────────────────────────────────────────┤
│ 1 notes from current page                             │
├────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────┐  │
│  │ "Selected text excerpt..."                        │  │
│  │                                                  │  │
│  │ AI response preview with markdown...             │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │ "Another note..."                                │  │
│  │                                                  │  │
│  │ Response...                                      │  │
│  └──────────────────────────────────────────────────┘  │
├────────────────────────────────────────────────────────┤
│                              [Cancel]  [↓ Download]    │
└────────────────────────────────────────────────────────┘
```

**模态框样式规范**:

```css
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(100, 116, 139, 0.4); /* 半透明 slate */
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  animation: fadeIn 150ms ease;
}

.modal-content {
  background: #ffffff;
  border-radius: 16px;
  width: 90%;
  max-width: 520px;
  max-height: 85vh;
  overflow: hidden;
  box-shadow:
    0 24px 48px rgba(0, 0, 0, 0.12),
    0 8px 16px rgba(0, 0, 0, 0.08);
  animation: slideUp 200ms ease;
}

.modal-header {
  padding: 20px 24px 16px;
  border-bottom: 1px solid #f1f5f9;
  display: flex;
  align-items: center;
  gap: 12px;
}

.modal-title {
  font-size: 16px;
  font-weight: 600;
  color: #0f172a;
}

.note-count {
  font-size: 12px;
  color: #64748b;
  font-weight: 400;
}

.note-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 14px 16px;
  margin: 12px 24px;
}

.note-quote {
  font-size: 13px;
  color: #475569;
  border-left: 3px solid #3b82f6;
  padding-left: 10px;
  margin-bottom: 8px;
  font-style: italic;
}

.note-response {
  font-size: 13px;
  color: #334155;
  line-height: 1.5;
}

.modal-footer {
  padding: 16px 24px;
  border-top: 1px solid #f1f5f9;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.btn {
  padding: 9px 18px;
  font-size: 13px;
  font-weight: 500;
  border-radius: 8px;
  cursor: pointer;
  transition:
    background 150ms,
    transform 100ms;
  border: none;
}

.btn-cancel {
  background: #f1f5f9;
  color: #475569;
}

.btn-cancel:hover {
  background: #e2e8f0;
}

.btn-confirm {
  background: #0f172a;
  color: #ffffff;
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-confirm:hover {
  background: #1e293b;
}

.btn-confirm:active {
  transform: scale(0.98);
}
```

---

## 3. 完整样式对比

| 属性   | 现行方案       | 极简优雅方案        |
| ------ | -------------- | ------------------- |
| 尺寸   | 默认           | 320px 固定          |
| 背景   | `#1a1a2e` 深色 | `#ffffff` 浅色      |
| 选择器 | 无样式         | 带 label + 图标下拉 |
| 按钮   | 无渐变         | 渐变 + 阴影         |
| 模态框 | 深色 `#1a1a2e` | **浅色白色主题**    |
| 图标   | 文字 `×`       | SVG Heroicons       |
| 过渡   | 无             | 150ms ease          |

---

## 4. 配色方案

| 用途           | 颜色      | 值        |
| -------------- | --------- | --------- |
| Primary        | Blue      | `#3b82f6` |
| Primary Dark   | Blue 600  | `#2563eb` |
| Text Primary   | Slate 800 | `#1e293b` |
| Text Secondary | Slate 500 | `#64748b` |
| Text Muted     | Slate 400 | `#94a3af` |
| Background     | Slate 50  | `#f8fafc` |
| Border         | Slate 200 | `#e2e8f0` |
| Hover BG       | Slate 100 | `#f1f5f9` |

---

## 5. 文件修改清单

| 文件                                                  | 修改内容          |
| ----------------------------------------------------- | ----------------- |
| `src/pages/popup/Popup.tsx`                           | 重构为浅色极简 UI |
| `src/pages/popup/popup.css`                           | 添加完整样式      |
| `src/pages/content/components/ExportPreviewModal.tsx` | 适配浅色主题      |

---

## 6. 实现优先级

1. **P0**: Popup 选择器 + 导出按钮
2. **P0**: 模态框浅色主题适配
3. **P1**: 动画过渡效果

---

## 7. 验收标准

- [ ] Popup 宽度 320px，浅色主题
- [ ] Provider 下拉选择器样式美观
- [ ] Prompt 模板下拉选择器样式美观
- [ ] 导出按钮带渐变和阴影
- [ ] 模态框为浅色主题
- [ ] 所有图标为 SVG（无 emoji）
- [ ] 过渡动画 150-300ms
