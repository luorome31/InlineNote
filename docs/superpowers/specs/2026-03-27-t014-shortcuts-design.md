# T014 快捷键体系设计

## 1. 概述

T014 实现浏览器扩展的键盘快捷键体系，包括：Alt+Click 创建笔记（已有）、Escape 取消（关闭卡片+清除高亮）、Ctrl+S 导出预览。同时预留自定义快捷键扩展性，支持未来用户配置 {Key}+Click 形式的快捷键。

## 2. 需求确认

| 快捷键    | 行为                                    | 状态       |
| --------- | --------------------------------------- | ---------- |
| Alt+Click | 对当前高亮元素创建笔记                  | 已有，保留 |
| Escape    | 关闭已打开的卡片 + 清除高亮状态         | 新增       |
| Ctrl+S    | 打开导出预览模态框，确认后下载 Markdown | 新增       |

**关键约束**：

- 必须保持 `{Key}+Click` 形式创建笔记，确保用户知道针对哪部分内容生成笔记
- 未来支持用户自定义快捷键

## 3. 架构设计

### 3.1 新增文件

```
src/pages/content/
├── services/
│   └── KeyboardController.ts    # 键盘事件管理器
├── components/
│   └── ExportPreviewModal.tsx   # 导出预览模态框（Shadow DOM）
└── types/
    └── shortcut.types.ts        # 快捷键类型定义
```

### 3.2 模块职责

| 模块                 | 职责                                  |
| -------------------- | ------------------------------------- |
| `KeyboardController` | 注册全局 keydown 监听，分发快捷键事件 |
| `ExportPreviewModal` | 渲染笔记预览列表，确认后触发下载      |
| `shortcut.types.ts`  | 定义 ShortcutConfig 接口和默认配置    |

### 3.3 数据流

```
User 按 Ctrl+S
    ↓
KeyboardController (keydown 监听)
    ↓
从 chrome.storage.local 读取当前页笔记数据
    ↓
渲染 ExportPreviewModal (Shadow DOM)
    ↓
用户确认 → generateMarkdown() → Blob 下载
用户取消/ESC → 关闭模态框
```

## 4. 接口设计

### 4.1 ShortcutConfig

```typescript
// src/pages/content/types/shortcut.types.ts

export interface SingleShortcut {
  key: string; // 键名（如 's', 'n', 'click'）
  modifiers: ('alt' | 'ctrl' | 'shift')[]; // 修饰键数组
}

export interface ShortcutConfig {
  createNote: SingleShortcut; // 创建笔记快捷键
  // 未来可扩展：
  // exportPage: SingleShortcut;
  // cancelAction: SingleShortcut;
}

export const DEFAULT_SHORTCUTS: ShortcutConfig = {
  createNote: { key: 'click', modifiers: ['alt'] }, // {Key}+Click 形式
};
```

### 4.2 KeyboardController

```typescript
export class KeyboardController {
  constructor(options: {
    onEscape: () => void;
    onExportShortcut: () => void;
    onCreateNote: (element: HTMLElement, text: string) => void;
  });

  start(): void; // 注册事件监听
  stop(): void; // 注销事件监听
  dispose(): void; // 清理所有资源
}
```

### 4.3 ExportPreviewModal

```typescript
export interface ExportPreviewModalOptions {
  notes: NoteData[]; // 当前页笔记列表
  pageUrl: string; // 页面 URL
  pageTitle: string; // 页面标题
  onConfirm: () => void; // 确认下载回调
  onCancel: () => void; // 取消回调
}

export class ExportPreviewModal {
  constructor(options: ExportPreviewModalOptions);
  mount(): void; // 挂载到 DOM
  unmount(): void; // 卸载
}
```

## 5. Escape 行为详细设计

当用户按 Escape 时：

1. **关闭卡片**（如果存在）
   - 调用 `noteCard.unmount()`
   - 触发 `HighlightController.clearHighlight()`

2. **清除高亮状态**
   - 设置 `selectedBlockRef.current = null`
   - 重置 UI 显示初始状态

3. **关闭导出模态框**（如果存在）
   - 调用 `exportPreviewModal.unmount()`

## 6. Ctrl+S 导出流程

1. 按 Ctrl+S 触发 `KeyboardController`
2. 从 `chrome.storage.local` 读取当前页笔记：`storageService.getNotesByUrl(pageUrl)`
3. 渲染 `ExportPreviewModal` 显示笔记预览
4. 用户操作：
   - **确认**：调用 `generateMarkdown()` 生成内容 → `downloadBlob()`
   - **取消/ESC**：调用 `exportPreviewModal.unmount()`

## 7. 扩展性预留

### 7.1 用户自定义快捷键（未来）

通过 `chrome.storage.local` 存储用户偏好：

```typescript
// 未来 Options 页面可配置
interface UserShortcutPrefs {
  shortcuts: ShortcutConfig;
}
```

### 7.2 {Key}+Click 形式

`createNote` 的 `key: 'click'` 表示点击行为，修饰键（alt/ctrl/shift）在 modifiers 中指定。这种设计确保：

- 用户始终通过点击选择目标元素
- 快捷键只负责"触发"创建动作
- 避免了"不知道针对哪部分生成笔记"的困惑

## 8. 测试要点

| 功能              | 测试场景                                   |
| ----------------- | ------------------------------------------ |
| Escape 关闭卡片   | 卡片打开时按 Escape，验证卡片关闭+高亮清除 |
| Escape 关闭模态框 | 模态框打开时按 Escape，验证模态框关闭      |
| Ctrl+S 打开预览   | 按 Ctrl+S，验证模态框渲染                  |
| 下载功能          | 确认下载后验证 Markdown 文件生成           |

## 9. 依赖关系

- T002 (Content Script 骨架) ✅
- T004 (Shadow DOM 笔记卡片) ✅
- T008 (笔记数据模型) - 完成后 types 可复用
- T011 (Popup UI) - ExportPreviewModal 可参考其设计
