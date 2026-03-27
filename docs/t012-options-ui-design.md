# T012: Options UI 设计

## 概述

- **设计关键词**: 极简风、优雅、符合浏览器扩展使用习惯
- **T012 任务**: Options 设置页面（API Key 管理 + 自定义 Prompt 模板管理）
- **依赖**: 无

---

## 1. 设计原则

### 1.1 参考规范

| 规范          | 实施                        |
| ------------- | --------------------------- |
| 极简主义      | 卡片式布局，分组清晰        |
| 表单最佳实践  | 标签、placeholder、状态反馈 |
| 无 emoji 图标 | 使用 SVG (Heroicons/Lucide) |
| 渐进式披露    | 复杂设置默认折叠            |
| 过渡动画      | 150-300ms ease              |

### 1.2 文字策略

| 元素         | 处理方式               |
| ------------ | ---------------------- |
| Section 标题 | 图标 + 简短英文标题    |
| 输入框 Label | 简洁英文或 placeholder |
| 按钮         | 图标或简短动词         |

---

## 2. 设计方案

### 2.1 整体外观

**尺寸**: 居中，最大宽度 640px

```
┌──────────────────────────────────────────────────────────┐
│                                                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │  🔑  API Keys                                      │  │
│  ├────────────────────────────────────────────────────┤  │
│  │                                                     │  │
│  │  ┌──────────────────────────────────────────────┐ │  │
│  │  │ DeepSeek                          [••••••••]  │ │  │
│  │  └──────────────────────────────────────────────┘ │  │
│  │  ┌──────────────────────────────────────────────┐ │  │
│  │  │ OpenAI                            [••••••••]  │ │  │
│  │  └──────────────────────────────────────────────┘ │  │
│  │                                                     │  │
│  │  + Add new key                                     │  │
│  │                                                     │  │
│  └────────────────────────────────────────────────────┘  │
│                                                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │  📝  Prompt Templates                               │  │
│  ├────────────────────────────────────────────────────┤  │
│  │                                                     │  │
│  │  Summary                                           │  │
│  │  ┌──────────────────────────────────────────────┐ │  │
│  │  │ Summarize the following: {{text}}             │ │  │
│  │  └──────────────────────────────────────────────┘ │  │
│  │                                             [✏]   │  │
│  │                                                     │  │
│  │  Translate                                         │  │
│  │  ┌──────────────────────────────────────────────┐ │  │
│  │  │ Translate to English: {{text}}               │ │  │
│  │  └──────────────────────────────────────────────┘ │  │
│  │                                             [✏]   │  │
│  │                                                     │  │
│  │  + Add template                                    │  │
│  │                                                     │  │
│  └────────────────────────────────────────────────────┘  │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

### 2.2 Section: API Keys

#### 2.2.1 卡片头部

```
┌────────────────────────────────────────────────────┐
│  🔑  API Keys                               [+]   │
└────────────────────────────────────────────────────┘
```

**样式**:

```css
.section-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  margin-bottom: 20px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.section-header {
  padding: 16px 20px;
  border-bottom: 1px solid #f1f5f9;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
}

.section-icon {
  width: 18px;
  height: 18px;
  color: #3b82f6;
}
```

#### 2.2.2 Key 列表

```
│  DeepSeek                         [••••••••••••]  [🗑]  │
│  OpenAI                           [••••••••••••]  [🗑]  │
```

**样式**:

```css
.api-key-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 20px;
  border-bottom: 1px solid #f8fafc;
  transition: background 150ms;
}

.api-key-item:last-child {
  border-bottom: none;
}

.api-key-item:hover {
  background: #fafbfc;
}

.provider-name {
  width: 100px;
  font-size: 13px;
  font-weight: 500;
  color: #475569;
}

.key-input-wrapper {
  flex: 1;
  position: relative;
}

.key-input {
  width: 100%;
  padding: 9px 14px;
  font-size: 13px;
  font-family: 'SF Mono', Monaco, monospace;
  color: #1e293b;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  transition:
    border-color 150ms,
    background 150ms,
    box-shadow 150ms;
}

.key-input:focus {
  outline: none;
  border-color: #3b82f6;
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.key-input::placeholder {
  color: #94a3af;
}

.delete-btn {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  color: #94a3af;
  border-radius: 6px;
  cursor: pointer;
  transition:
    color 150ms,
    background 150ms;
}

.delete-btn:hover {
  color: #ef4444;
  background: #fef2f2;
}
```

#### 2.2.3 添加按钮

```
│  + Add new key                                       │
```

**样式**:

```css
.add-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: calc(100% - 40px);
  margin: 12px 20px 16px;
  padding: 10px 16px;
  font-size: 13px;
  font-weight: 500;
  color: #64748b;
  background: none;
  border: 1.5px dashed #cbd5e1;
  border-radius: 8px;
  cursor: pointer;
  transition:
    border-color 150ms,
    color 150ms,
    background 150ms;
}

.add-btn:hover {
  border-color: #3b82f6;
  color: #3b82f6;
  background: #f8fafc;
}

.add-btn svg {
  width: 16px;
  height: 16px;
}
```

### 2.3 Section: Prompt Templates

#### 2.3.1 模板卡片

```
│  Summary                                            │
│  ┌──────────────────────────────────────────────┐  │
│  │ Summarize the following: {{text}}            │  │
│  └──────────────────────────────────────────────┘  │
│                                            [✏] [🗑] │
│                                                     │
│  Translate                                         │
│  ┌──────────────────────────────────────────────┐  │
│  │ Translate to English: {{text}}                │  │
│  └──────────────────────────────────────────────┘  │
│                                            [✏] [🗑] │
```

**样式**:

```css
.template-item {
  padding: 16px 20px;
  border-bottom: 1px solid #f8fafc;
}

.template-item:last-of-type {
  border-bottom: none;
}

.template-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.template-name {
  font-size: 13px;
  font-weight: 500;
  color: #475569;
}

.template-actions {
  display: flex;
  gap: 4px;
}

.template-textarea {
  width: 100%;
  min-height: 56px;
  padding: 10px 14px;
  font-size: 13px;
  font-family: 'SF Mono', Monaco, monospace;
  line-height: 1.5;
  color: #1e293b;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  resize: vertical;
  transition:
    border-color 150ms,
    background 150ms,
    box-shadow 150ms;
  box-sizing: border-box;
}

.template-textarea:focus {
  outline: none;
  border-color: #3b82f6;
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.template-textarea::placeholder {
  color: #94a3af;
}

/* 变量高亮 */
.template-textarea:has({{text}}) {
  /* 可选：添加变量高亮样式 */
}
```

#### 2.3.2 模板变量提示

```
│  Variables: {{text}} - your selected content        │
```

**样式**:

```css
.var-hint {
  font-size: 11px;
  color: #94a3af;
  margin-top: 6px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.var-hint code {
  background: #f1f5f9;
  padding: 1px 5px;
  border-radius: 4px;
  font-family: 'SF Mono', Monaco, monospace;
  font-size: 11px;
  color: #3b82f6;
}
```

### 2.4 页面容器

**样式**:

```css
.page-container {
  max-width: 640px;
  margin: 0 auto;
  padding: 32px 24px;
  background: #f8fafc;
  min-height: 100vh;
}

/* 响应式 */
@media (max-width: 680px) {
  .page-container {
    padding: 20px 16px;
  }

  .api-key-item {
    flex-wrap: wrap;
  }

  .key-input-wrapper {
    width: 100%;
    order: 2;
    margin-top: 8px;
  }

  .delete-btn {
    order: 3;
    margin-left: auto;
  }
}
```

---

## 3. 完整样式对比

| 属性     | 现行方案 | 极简优雅方案   |
| -------- | -------- | -------------- |
| 布局     | 默认     | 居中 640px     |
| 背景     | 默认     | `#f8fafc` 淡灰 |
| Section  | 无       | 卡片 + 阴影    |
| API Key  | 无样式   | 密码输入框     |
| 删除按钮 | 无       | SVG 图标       |
| 编辑按钮 | 无       | SVG 图标       |
| 模板编辑 | 无       | Textarea       |
| 变量提示 | 无       | 代码高亮       |
| 响应式   | 无       | 移动端适配     |

---

## 4. 配色方案

| 用途           | 颜色      | 值        |
| -------------- | --------- | --------- |
| Primary        | Blue      | `#3b82f6` |
| Danger         | Red 500   | `#ef4444` |
| Text Primary   | Slate 900 | `#0f172a` |
| Text Secondary | Slate 600 | `#475569` |
| Text Muted     | Slate 400 | `#94a3af` |
| Background     | Slate 50  | `#f8fafc` |
| Card BG        | White     | `#ffffff` |
| Border         | Slate 200 | `#e2e8f0` |
| Input BG       | Slate 100 | `#f1f5f9` |

---

## 5. 文件修改清单

| 文件                            | 修改内容       |
| ------------------------------- | -------------- |
| `src/pages/options/Options.tsx` | 重构为卡片布局 |
| `src/pages/options/options.css` | 添加完整样式   |

---

## 6. 实现优先级

1. **P0**: API Keys Section（添加/删除/编辑）
2. **P0**: Prompt Templates Section（查看/编辑）
3. **P1**: 添加新模板功能
4. **P1**: 变量提示 `{{text}}`
5. **P2**: 响应式布局

---

## 7. 验收标准

- [ ] Options 页面居中显示，最大宽度 640px
- [ ] API Keys 卡片式布局
- [ ] API Key 输入框带密码样式
- [ ] 删除按钮为 SVG 图标
- [ ] Prompt 模板可编辑
- [ ] 模板变量 `{{text}}` 高亮显示
- [ ] 添加按钮为虚线边框
- [ ] 响应式适配移动端
